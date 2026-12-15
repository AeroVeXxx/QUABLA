import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rm, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const problemBank = join(root, "content", "problem-bank");
export const openBank = join(root, "content", "problem-open");
export const bankArchive = join(root, "outputs", "olympiad-bank", "quabla-problem-bank.tar.gz");
export const sha256 = data => createHash("sha256").update(data).digest("hex");
export const readJson = async path => JSON.parse(await readFile(path, "utf8"));
export const writeJson = (path, data) => writeFile(path, JSON.stringify(data));
export const compare = (a, b) => a === b ? 0 : a < b ? -1 : 1;

export async function statIfPresent(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return null;
  }
}

export async function runCli(main) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

export function assertOutside(directory, input) {
  const path = relative(directory, input);
  if (path === "" || (!isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep))) {
    throw new Error(`Path must be outside ${directory}: ${input}`);
  }
}

export async function withLock(target, operation) {
  const parent = dirname(target);
  await mkdir(parent, { recursive: true });
  const path = join(parent, "." + basename(target) + ".quabla.lock");
  let lock;
  try {
    lock = await open(path, "wx");
  } catch (error) {
    if (error.code === "EEXIST") throw new Error(`A build already holds the lock for ${target}: ${path}`);
    throw error;
  }
  try {
    return await operation();
  } finally {
    await lock.close();
    await unlink(path);
  }
}

export async function buildDirectory(destination, build, { replaceCatalog = false } = {}) {
  return withLock(destination, async () => {
    const existing = await statIfPresent(destination);
    if (existing) {
      const fail = () => new Error(`Refusing to replace the output directory: ${destination}`);
      if (!replaceCatalog || !existing.isDirectory()) throw fail();
      const catalog = await statIfPresent(join(destination, "catalog.json"));
      if (!catalog?.isFile() && (await readdir(destination)).length) throw fail();
    }
    const temporary = await mkdtemp(join(dirname(destination), ".quabla-build-"));
    const stage = join(temporary, "build");
    const previous = join(temporary, "previous");
    let keepBackup = false;
    try {
      await mkdir(stage);
      const result = await build(stage, Boolean(existing));
      if (existing) await rename(destination, previous);
      try {
        await rename(stage, destination);
      } catch (error) {
        if (existing) {
          try {
            await rename(previous, destination);
          } catch (restoreError) {
            keepBackup = true;
            throw new Error(`Could not publish or restore ${destination}. Your previous files are in ${previous}. ${restoreError.message}`, { cause: error });
          }
        }
        throw error;
      }
      return result;
    } finally {
      if (!keepBackup) await rm(temporary, { recursive: true, force: true });
    }
  });
}

export async function writeAtomic(path, data) {
  const temporary = path + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temporary, data, { flag: "wx" });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
