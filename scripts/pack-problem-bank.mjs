/** Create the release asset consumed by the Pages workflow. */
import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { assertOutside, bankArchive, problemBank, runCli, statIfPresent, withLock } from "./lib/files.mjs";
import { packProblemArchive } from "./lib/problem-archive.mjs";
import { loadCatalog } from "./lib/problem-bank.mjs";

await runCli(async () => {
  const usage = "Usage: npm run pack:problems -- [output.tar.gz] [--bank <directory>] [--replace]";
  const { values, positionals } = parseArgs({
    options: { help: { type: "boolean", short: "h" }, bank: { type: "string", default: problemBank }, replace: { type: "boolean" } },
    allowPositionals: true,
  });
  if (values.help) return console.log(usage);
  if (positionals.length > 1) throw new Error(usage);
  const source = resolve(values.bank);
  const output = resolve(positionals[0] ?? bankArchive);
  assertOutside(source, output);
  await withLock(source, async () => {
    await loadCatalog(source);
    await withLock(output, async () => {
      const existing = await statIfPresent(output);
      if (existing && (!values.replace || !existing.isFile())) throw new Error(`Output already exists: ${output}`);
      const temporary = output + "." + randomUUID() + ".tmp";
      try {
        await packProblemArchive(source, temporary);
        await rename(temporary, output);
      } finally {
        await rm(temporary, { force: true });
      }
    });
  });
  console.log(`Wrote ${output}`);
});
