import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readdir, stat } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import tar from "tar-stream";

export const siteLimit = 1_000_000_000;
const extensions = new Set([".json", ".png", ".jpg", ".jpeg", ".webp"]);
const invalidName = /[<>:"\\|?*\x00-\x1f]|[. ]$/;
const windowsDevice = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i;

function validate(header) {
  const parts = header.name.replace(/\/$/, "").split("/");
  const directory = header.type === "directory";
  if (parts[0] !== "problem-bank" || parts.some(part => !part || part.startsWith(".") || invalidName.test(part) || windowsDevice.test(part))
    || (directory ? header.size !== 0 : header.type !== "file" || parts.length < 2 || !extensions.has(extname(parts.at(-1)).toLowerCase()))) {
    throw new Error(`Unexpected archive member: ${header.name} (${header.type})`);
  }
  if (!Number.isSafeInteger(header.size) || header.size < 0) throw new Error(`Invalid archive size: ${header.name}`);
  return parts;
}

export async function extractProblemArchive(archive, destination, byteLimit) {
  const entries = tar.extract();
  const unpacking = pipeline(createReadStream(archive), createGunzip(), entries);
  unpacking.catch(() => {});
  const paths = new Set();
  const files = new Set();
  let bytes = 0;
  try {
    for await (const entry of entries) {
      const parts = validate(entry.header);
      const name = parts.join("/").toLowerCase();
      if (paths.has(name)) throw new Error(`Duplicate archive member: ${entry.header.name}`);
      paths.add(name);
      bytes += entry.header.size;
      if (bytes > byteLimit) throw new Error("The archive would exceed the GitHub Pages 1 GB limit.");
      const path = join(destination, ...parts);
      if (entry.header.type === "directory") {
        await mkdir(path, { recursive: true });
        entry.resume();
      } else {
        await mkdir(dirname(path), { recursive: true });
        await pipeline(entry, createWriteStream(path, { flags: "wx" }));
        files.add(parts.slice(1).join("/"));
      }
    }
    await unpacking;
    return { bytes, files };
  } catch (error) {
    entries.destroy();
    await unpacking.catch(() => {});
    throw error;
  }
}

export async function packProblemArchive(bank, output) {
  const pack = tar.pack();
  const writing = pipeline(pack, createGzip(), createWriteStream(output, { flags: "wx" }));
  writing.catch(() => {});

  async function add(directory, prefix) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1);
    for (const entry of entries) {
      const path = join(directory, entry.name);
      const name = prefix + "/" + entry.name;
      if (entry.isDirectory()) {
        validate({ name, type: "directory", size: 0 });
        await add(path, name);
        continue;
      }
      if (!entry.isFile()) throw new Error(`Unexpected file in the problem bank: ${path}`);
      const header = { name, type: "file", size: (await stat(path)).size, mode: 0o644, mtime: new Date(0) };
      validate(header);
      await pipeline(createReadStream(path), pack.entry(header));
    }
  }

  try {
    await add(bank, "problem-bank");
    pack.finalize();
    await writing;
  } catch (error) {
    pack.destroy();
    await writing.catch(() => {});
    throw error;
  }
}
