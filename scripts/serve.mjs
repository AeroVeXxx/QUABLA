import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createSupportApi } from "./support-server.mjs";

const { values } = parseArgs({ options: {
  port: { type: "string", default: "8080" },
  host: { type: "string", default: "127.0.0.1" },
} });
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid port");

const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const publicPaths = new Set(["index.html", "assets", "content", "css", "js", "vendor"]);
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".pdf": "application/pdf",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};
const support = createSupportApi();

const server = createServer({ requestTimeout: 20000, headersTimeout: 10000 }, async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  let pathname;
  try { pathname = new URL(request.url, "http://localhost").pathname; }
  catch { return response.writeHead(400).end(); }
  if (pathname.startsWith("/api/support/")) {
    try {
      await support(request, response, pathname);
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
  try {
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
    response.writeHead(200, { "Content-Type": type, "Content-Length": metadata.size, "Cache-Control": "no-cache" });
    if (request.method === "HEAD") return response.end();
    const stream = createReadStream(file);
    stream.on("error", () => response.destroy());
    response.on("close", () => stream.destroy());
    stream.pipe(response);
  } catch {
    if (!response.headersSent) response.writeHead(404).end();
  }
});

server.listen(port, values.host, () => console.log(`QUABLA http://${values.host}:${port}/`));
