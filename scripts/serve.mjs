import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { isIP } from "node:net";
import { dirname, extname, isAbsolute, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: {
  port: { type: "string" },
  host: { type: "string" },
  "public-support": { type: "boolean", default: false },
} });
const publicSupport = values["public-support"];
const port = Number(values.port ?? (publicSupport ? process.env.PORT : undefined) ?? "8080");
const host = values.host ?? (publicSupport ? "0.0.0.0" : "127.0.0.1");
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid port");

const railway = publicSupport && Boolean(process.env.RAILWAY_ENVIRONMENT_ID);
let publicSite;
if (publicSupport) {
  publicSite = new URL(process.env.QUABLA_PUBLIC_SITE_URL || "https://aerovexxx.github.io/QUABLA/");
  if (publicSite.protocol !== "https:" || publicSite.username || publicSite.password || publicSite.hash) {
    throw new Error("QUABLA_PUBLIC_SITE_URL must be an HTTPS site URL without credentials or a fragment.");
  }
  const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
  if (railway && !mount) throw new Error("Attach a persistent volume before starting the support service.");
  if (mount) process.env.QUABLA_SUPPORT_DATA = join(mount, "quabla-support");
  if (!process.env.QUABLA_SUPPORT_DATA || !isAbsolute(process.env.QUABLA_SUPPORT_DATA)) {
    throw new Error("Set QUABLA_SUPPORT_DATA to a dedicated directory on persistent storage.");
  }
  if (!process.env.QUABLA_SUPPORT_ADMIN_ORIGIN && process.env.RAILWAY_PUBLIC_DOMAIN) {
    process.env.QUABLA_SUPPORT_ADMIN_ORIGIN = `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  }
  if (!process.env.QUABLA_SUPPORT_ADMIN_ORIGIN || !process.env.QUABLA_SUPPORT_ADMIN_KEY) {
    throw new Error("Configure the public HTTPS admin origin and an owner key before deploying support.");
  }
  process.env.QUABLA_SUPPORT_ORIGINS ??= publicSite.origin;
}

const requestHost = request => (railway ? request.headers["x-forwarded-host"] : undefined) || request.headers.host;
const requestAddress = request => {
  const forwarded = railway && request.headers["x-real-ip"];
  return typeof forwarded === "string" && isIP(forwarded) ? forwarded : request.socket.remoteAddress;
};
const { createSupportApi } = await import("./support-server.mjs");
const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const publicPaths = new Set(["support-admin.html", "assets", "css", "js"]);
if (!publicSupport) for (const path of ["index.html", "google562257c8fdf64900.html", "content", "vendor"]) publicPaths.add(path);
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".pdf": "application/pdf",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};
const support = createSupportApi({ requestHost, requestAddress });

const server = createServer({ requestTimeout: publicSupport ? 120000 : 20000, headersTimeout: 10000 }, async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  let url;
  try { url = new URL(request.url, "http://localhost"); }
  catch { return response.writeHead(400).end(); }
  if (url.pathname === "/healthz" && request.method === "GET") {
    response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    return response.end(JSON.stringify({ service: "quabla-support", ready: true }));
  }
  if (url.pathname.startsWith("/api/support/")) {
    try {
      await support(request, response, url);
    } catch (error) {
      console.error(error.message);
      if (!response.headersSent) {
        response.writeHead(500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        response.end(JSON.stringify({ error: "service-unavailable" }));
      }
    }
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405).end();
  if (publicSite && ["/", "/index.html"].includes(url.pathname)) {
    return response.writeHead(302, { Location: publicSite.href, "Cache-Control": "no-store" }).end();
  }
  try {
    const pathname = url.pathname.replace(/^\/support-admin\/?$/, "/support-admin.html");
    const name = decodeURIComponent(pathname).replace(/^\/+/, "") || "index.html";
    const parts = name.split("/");
    const type = mime[extname(name).toLowerCase()];
    if (!type || !publicPaths.has(parts[0]) || parts.some(part => part.startsWith(".") || part.includes("\\"))) {
      return response.writeHead(404).end();
    }
    const file = await realpath(resolve(root, name));
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    const metadata = await stat(file);
    if (!metadata.isFile()) return response.writeHead(404).end();
    const headers = { "Content-Type": type, "Content-Length": metadata.size, "Cache-Control": "no-cache" };
    if (name === "support-admin.html") {
      headers["Content-Security-Policy"] = "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
      headers["Cache-Control"] = "no-store";
      headers["Referrer-Policy"] = "no-referrer";
    }
    response.writeHead(200, headers);
    if (request.method === "HEAD") return response.end();
    const stream = createReadStream(file);
    stream.on("error", () => response.destroy());
    response.on("close", () => stream.destroy());
    stream.pipe(response);
  } catch {
    if (!response.headersSent) response.writeHead(404).end();
  }
});

server.listen(port, host, () => console.log(`QUABLA http://${host}:${port}/`));
