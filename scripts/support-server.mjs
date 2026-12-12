import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createAdminApi } from "./support-admin.mjs";

const statuses = new Set(["received", "in-progress", "resolved"]);
const categories = new Set(["bug", "content", "suggestion"]);
const maxImage = 5 * 1024 * 1024;
const maxRequest = maxImage + 24 * 1024;
const ticketRoute = /^\/api\/support\/tickets(?:\/([0-9a-f-]{36}))?$/;
const mimeExtensions = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const directory = resolve(process.env.QUABLA_SUPPORT_DATA || join(homedir(), ".quabla-support"));
const privateFiles = ["owner-key.txt", "support.sqlite", "support.sqlite-wal", "support.sqlite-shm", "support.sqlite-journal"];

function openDatabase() {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const files = readdirSync(directory, { withFileTypes: true });
  if (lstatSync(directory).isSymbolicLink() || files.some(file => !file.isFile() || !privateFiles.includes(file.name))) {
    throw new Error("Use a dedicated support data directory containing only the owner key and SQLite files.");
  }
  if (process.platform === "win32") {
    const script = fileURLToPath(new URL("./protect-support-data.ps1", import.meta.url));
    execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script,
      "-Directory", directory], { windowsHide: true });
  } else {
    chmodSync(directory, 0o700);
    for (const file of files) chmodSync(join(directory, file.name), 0o600);
  }
  const db = new DatabaseSync(join(directory, "support.sqlite"));
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      key_hash TEXT UNIQUE NOT NULL,
      request_hash TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      reference TEXT NOT NULL,
      description TEXT NOT NULL,
      screenshot_type TEXT,
      screenshot BLOB,
      status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in-progress', 'resolved')),
      reply TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  return db;
}

const publicColumns = `id, category, title, status, reply, created_at AS createdAt,
  updated_at AS updatedAt, screenshot_type IS NOT NULL AS hasScreenshot`;
const hash = value => createHash("sha256").update(value).digest("hex");

function json(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

function screenshotType(bytes) {
  if (bytes.length >= 33 && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) &&
      bytes.toString("ascii", 12, 16) === "IHDR") return "image/png";
  if (bytes.length > 4 && bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")) &&
      bytes.subarray(-2).equals(Buffer.from("ffd9", "hex"))) return "image/jpeg";
  if (bytes.length >= 20 && bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP" && bytes.readUInt32LE(4) + 8 === bytes.length) return "image/webp";
  return null;
}

async function readSubmission(request, response) {
  if (!/^multipart\/form-data\s*;/i.test(request.headers["content-type"] ?? "")) {
    json(response, 415, { error: "invalid-report" });
    return;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxRequest) {
      response.setHeader("Connection", "close");
      json(response, 413, { error: "file-too-large" });
      return;
    }
    chunks.push(chunk);
  }
  let form;
  try {
    form = await new Response(Buffer.concat(chunks, size), {
      headers: { "Content-Type": request.headers["content-type"] },
    }).formData();
  } catch {
    json(response, 400, { error: "invalid-report" });
    return;
  }
  const readText = key => typeof form.get(key) === "string" ? form.get(key).trim() : "";
  const category = readText("category");
  const title = readText("title");
  const reference = readText("reference");
  const description = readText("description");
  if (!categories.has(category) || !title || title.length > 100 || !description || description.length > 2000 || reference.length > 200) {
    json(response, 400, { error: "invalid-report" });
    return;
  }
  const image = form.get("screenshot");
  if (image !== null && (!(image instanceof File) || image.size === 0)) {
    json(response, 415, { error: "invalid-screenshot" });
    return;
  }
  if (image?.size > maxImage) {
    json(response, 413, { error: "file-too-large" });
    return;
  }
  const screenshot = image ? Buffer.from(await image.arrayBuffer()) : null;
  const type = screenshot ? screenshotType(screenshot) : null;
  if (screenshot && (!type || (image.type && image.type !== "application/octet-stream" && image.type !== type))) {
    json(response, 415, { error: "invalid-screenshot" });
    return;
  }
  const requestHash = createHash("sha256").update(JSON.stringify([category, title, reference, description, type]));
  if (screenshot) requestHash.update(screenshot);
  return { category, title, reference, description, type, screenshot, requestHash: requestHash.digest("hex") };
}

export function createSupportApi({ requestHost, requestAddress }) {
  const db = openDatabase();
  const admin = createAdminApi(db, { directory, publicColumns, statuses, mimeExtensions, json, requestHost, requestAddress });
  const insert = db.prepare(`
    INSERT INTO tickets (id, key_hash, request_hash, category, title, reference, description,
      screenshot_type, screenshot, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (key_hash) DO NOTHING RETURNING ${publicColumns}
  `);
  const find = db.prepare(`SELECT ${publicColumns} FROM tickets WHERE id = ? AND key_hash = ?`);
  const findSubmission = db.prepare(`SELECT ${publicColumns}, request_hash FROM tickets WHERE key_hash = ?`);
  const hosts = new Set((process.env.QUABLA_SUPPORT_ORIGINS || "").split(",").map(value => value.trim()));
  const attempts = new Map();
  const timeWindow = 10 * 60 * 1000;
  const cleanup = setInterval(() => {
    for (const [address, limit] of attempts) if (limit.expires <= Date.now()) attempts.delete(address);
  }, timeWindow);
  cleanup.unref();

  return async (request, response, url) => {
    if (url.pathname.startsWith("/api/support/admin/")) return admin(request, response, url);
    const path = url.pathname.match(ticketRoute);
    if (!path) return json(response, 404, { error: "not-found" });
    const origin = request.headers.origin;
    const host = requestHost(request);
    if (origin) {
      if (!hosts.has(origin) && origin !== `http://${host}` && origin !== `https://${host}`) {
        return json(response, 403, { error: "origin-denied" });
      }
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Vary", "Origin");
    }
    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
      });
      response.end();
      return;
    }
    const key = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.authorization ?? "")?.[1];
    if (!key) return json(response, 401, { error: "access-denied" });
    const keyHash = hash(key);
    const id = path[1];
    if (request.method === "GET" && id) {
      const ticket = find.get(id, keyHash);
      return ticket ? json(response, 200, { ticket }) : json(response, 404, { error: "not-found" });
    }
    if (request.method !== "POST" || id) return json(response, 405, { error: "method-not-allowed" });
    const address = requestAddress(request);
    const timestamp = Date.now();
    let limit = attempts.get(address);
    if (!limit || limit.expires <= timestamp) {
      limit = { count: 0, expires: timestamp + timeWindow };
      attempts.set(address, limit);
    }
    if (limit.count >= 40) {
      response.setHeader("Retry-After", String(Math.ceil((limit.expires - timestamp) / 1000)));
      return json(response, 429, { error: "rate-limit" });
    }
    limit.count++;
    if (Number(request.headers["content-length"]) > maxRequest) {
      response.setHeader("Connection", "close");
      return json(response, 413, { error: "file-too-large" });
    }
    const report = await readSubmission(request, response);
    if (!report) return;
    const now = new Date().toISOString();
    const ticket = insert.get(randomUUID(), keyHash, report.requestHash, report.category, report.title, report.reference,
      report.description, report.type, report.screenshot, now, now);
    if (ticket) return json(response, 201, { ticket });
    const { request_hash: previousHash, ...previous } = findSubmission.get(keyHash);
    return previousHash === report.requestHash
      ? json(response, 200, { ticket: previous })
      : json(response, 409, { error: "previous-submission", ticket: previous });
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, id, value, ...message] = process.argv.slice(2);
  const db = openDatabase();
  try {
    if (command === "list") {
      console.table(db.prepare("SELECT id, title, status, updated_at FROM tickets ORDER BY updated_at DESC LIMIT 100").all());
    } else if (command === "show") {
      const ticket = db.prepare(`SELECT ${publicColumns}, reference, description, screenshot_type FROM tickets WHERE id = ?`).get(id);
      if (!ticket) throw new Error("Ticket not found");
      console.log(JSON.stringify(ticket, null, 2));
    } else if (command === "status" && statuses.has(value)) {
      const reply = message.join(" ").trim();
      if (reply.length > 2000) throw new Error("Keep the reply under 2000 characters");
      const { changes } = db.prepare("UPDATE tickets SET status = ?, reply = COALESCE(?, reply), updated_at = ? WHERE id = ?")
        .run(value, reply || null, new Date().toISOString(), id);
      if (!changes) throw new Error("Ticket not found");
      console.log(`Status updated to ${value}`);
    } else if (command === "screenshot" && value) {
      const ticket = db.prepare("SELECT screenshot_type, screenshot FROM tickets WHERE id = ?").get(id);
      if (!ticket?.screenshot) throw new Error("No screenshot for this ticket");
      const destination = `${value}.${mimeExtensions[ticket.screenshot_type]}`;
      writeFileSync(destination, ticket.screenshot, { flag: "wx", mode: 0o600 });
      console.log(destination);
    } else {
      throw new Error("Use list, show ID, status ID received|in-progress|resolved [reply], or screenshot ID destination-without-extension");
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
