import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const prefix = "/api/support/admin/";
const cookieName = "quabla_support_owner";
const sessionDuration = 12 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;
const pageSize = 25;
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;
const isLoopback = address => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address);
const digest = value => createHash("sha256").update(value).digest();

function ownerKey(directory) {
  const path = join(directory, "owner-key.txt");
  const provided = process.env.QUABLA_SUPPORT_ADMIN_KEY;
  if (provided !== undefined) {
    if (!tokenFormat.test(provided)) throw new Error("QUABLA_SUPPORT_ADMIN_KEY must be a generated 32-byte base64url key.");
    return digest(provided);
  }
  let key;
  try {
    key = readFileSync(path, "utf8").trim();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    key = randomBytes(32).toString("base64url");
    try {
      writeFileSync(path, key + "\n", { flag: "wx", mode: 0o600 });
    } catch (writeError) {
      if (writeError.code !== "EEXIST") throw writeError;
      key = readFileSync(path, "utf8").trim();
    }
  }
  if (!tokenFormat.test(key)) throw new Error("Invalid owner key in the private support data directory.");
  return digest(key);
}

async function readJson(request, response, json) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] || "")) {
    json(response, 415, { error: "invalid-input" });
    return;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 16384) {
      response.setHeader("Connection", "close");
      json(response, 413, { error: "invalid-input" });
      return;
    }
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch { /* Return the same response for all invalid JSON bodies. */ }
  json(response, 400, { error: "invalid-input" });
}

export function createAdminApi(db, { directory, publicColumns, statuses, mimeExtensions, json, requestHost, requestAddress }) {
  const keyHash = ownerKey(directory);
  const configured = process.env.QUABLA_SUPPORT_ADMIN_ORIGIN;
  const deployedOrigin = configured ? new URL(configured) : null;
  if (deployedOrigin && (deployedOrigin.protocol !== "https:" || configured !== deployedOrigin.origin)) {
    throw new Error("QUABLA_SUPPORT_ADMIN_ORIGIN must be an HTTPS origin without a path.");
  }
  const expectedOrigin = request => {
    const host = requestHost(request)?.toLowerCase();
    if (deployedOrigin) return host === deployedOrigin.host ? deployedOrigin.origin : null;
    if (isLoopback(request.socket.remoteAddress) && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host || "")) {
      return `http://${host}`;
    }
    return null;
  };

  const sessions = new Map();
  const attempts = new Map();
  const sessionHash = request => {
    const value = /(?:^|;\s*)quabla_support_owner=([A-Za-z0-9_-]{43})(?:;|$)/.exec(request.headers.cookie || "")?.[1];
    return value ? digest(value).toString("hex") : "";
  };
  const setCookie = (response, token, seconds) => response.setHeader("Set-Cookie",
    `${cookieName}=${token}; Path=${prefix}; HttpOnly; SameSite=Strict; Max-Age=${seconds}${deployedOrigin ? "; Secure" : ""}`);
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [hash, expires] of sessions) if (expires <= now) sessions.delete(hash);
    for (const [address, value] of attempts) if (value.expires <= now) attempts.delete(address);
  }, attemptWindow);
  cleanup.unref();

  db.function("support_fold", { deterministic: true }, value => value.normalize("NFC").toLowerCase());
  const filter = `WHERE ($status = '' OR status = $status) AND ($query = '' OR
    instr(support_fold(title), $query) > 0 OR instr(support_fold(description), $query) > 0 OR
    instr(support_fold(reference), $query) > 0 OR instr(id, $query) > 0)`;
  const count = db.prepare(`SELECT count(*) AS total FROM tickets ${filter}`);
  const list = db.prepare(`SELECT ${publicColumns} FROM tickets ${filter}
    ORDER BY updated_at DESC, id DESC LIMIT ${pageSize} OFFSET $offset`);
  const details = db.prepare(`SELECT ${publicColumns}, reference, description FROM tickets WHERE id = ?`);
  const attachment = db.prepare("SELECT screenshot_type, screenshot FROM tickets WHERE id = ?");
  const update = db.prepare(`UPDATE tickets SET status = ?, reply = ?, updated_at = ?
    WHERE id = ? AND updated_at = ? RETURNING ${publicColumns}, reference, description`);

  async function login(request, response, previousHash) {
    const now = Date.now();
    const address = requestAddress(request);
    let limit = attempts.get(address);
    if (!limit || limit.expires <= now) {
      limit = { count: 0, expires: now + attemptWindow };
      attempts.set(address, limit);
    }
    if (limit.count >= 8) {
      response.setHeader("Retry-After", String(Math.ceil((limit.expires - now) / 1000)));
      return json(response, 429, { error: "too-many-attempts" });
    }
    limit.count++;
    const input = await readJson(request, response, json);
    if (!input) return;
    if (typeof input.key !== "string" || !timingSafeEqual(digest(input.key.trim()), keyHash)) {
      return json(response, 401, { error: "invalid-key" });
    }
    const token = randomBytes(32).toString("base64url");
    sessions.delete(previousHash);
    sessions.set(digest(token).toString("hex"), now + sessionDuration);
    attempts.delete(address);
    setCookie(response, token, sessionDuration / 1000);
    return json(response, 200, { authenticated: true });
  }

  return async (request, response, url) => {
    const origin = expectedOrigin(request);
    const source = request.headers.origin;
    const method = request.method;
    const path = url.pathname.slice(prefix.length);
    if (!origin || (source && origin !== source) || (method !== "GET" && source !== origin)) {
      return json(response, 403, { error: "origin-denied" });
    }
    const hash = sessionHash(request);
    if (path === "session" && method === "POST") return login(request, response, hash);
    const expires = sessions.get(hash);
    if (!expires || expires <= Date.now()) {
      sessions.delete(hash);
      return json(response, 401, { error: "sign-in-required" });
    }
    if (path === "session" && method === "GET") return json(response, 200, { authenticated: true });
    if (path === "session" && method === "DELETE") {
      sessions.delete(hash);
      setCookie(response, "", 0);
      return json(response, 200, { authenticated: false });
    }
    if (path === "tickets" && method === "GET") {
      const status = url.searchParams.get("status") || "";
      const query = (url.searchParams.get("q") || "").trim().slice(0, 120).normalize("NFC").toLowerCase();
      const requestedPage = Number(url.searchParams.get("page") || 1);
      if ((status && !statuses.has(status)) || !Number.isSafeInteger(requestedPage) || requestedPage < 1) {
        return json(response, 400, { error: "invalid-input" });
      }
      const parameters = { $status: status, $query: query };
      const { total } = count.get(parameters);
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(requestedPage, pages);
      return json(response, 200, { tickets: list.all({ ...parameters, $offset: (page - 1) * pageSize }), total, page, pages });
    }
    const ticketPath = /^tickets\/([a-f0-9-]{36})(\/screenshot)?$/.exec(path);
    if (!ticketPath) return json(response, 404, { error: "not-found" });
    const [, id, imagePath] = ticketPath;
    if (imagePath && method === "GET") {
      const file = attachment.get(id);
      const extension = mimeExtensions[file?.screenshot_type];
      if (!file?.screenshot || !extension) return json(response, 404, { error: "not-found" });
      response.writeHead(200, {
        "Content-Type": file.screenshot_type,
        "Content-Disposition": `inline; filename="screenshot.${extension}"`,
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Cache-Control": "private, no-store",
      });
      return response.end(file.screenshot);
    }
    if (imagePath || (method !== "GET" && method !== "PATCH")) return json(response, 405, { error: "method-not-allowed" });
    const ticket = details.get(id);
    if (!ticket) return json(response, 404, { error: "not-found" });
    if (method === "GET") return json(response, 200, { ticket });
    const body = await readJson(request, response, json);
    if (!body) return;
    if (!statuses.has(body.status) || typeof body.reply !== "string" || body.reply.length > 2000 || typeof body.updatedAt !== "string") {
      return json(response, 400, { error: "invalid-input" });
    }
    const timestamp = new Date(Math.max(Date.now(), Date.parse(ticket.updatedAt) + 1)).toISOString();
    const saved = update.get(body.status, body.reply.trim(), timestamp, id, body.updatedAt);
    return saved ? json(response, 200, { ticket: saved }) : json(response, 409, { error: "ticket-changed" });
  };
}
