import { join } from "node:path";
import { readJson, statIfPresent, writeJson } from "./files.mjs";

export const shardSize = 64;

export function vocabularies(fields) {
  const tables = Object.fromEntries(fields.map(field => [field, new Map()]));
  return {
    index(field, value) {
      const table = tables[field];
      if (!table.has(value)) table.set(value, table.size);
      return table.get(value);
    },
    toObject() {
      return Object.fromEntries(Object.entries(tables).map(([field, table]) => [field, [...table.keys()]]));
    },
  };
}

export async function loadCatalog(directory) {
  const catalog = await readJson(join(directory, "catalog.json"));
  if (catalog.version !== 1 || !Number.isSafeInteger(catalog.size) || catalog.size < 1
    || !Array.isArray(catalog.rows) || !catalog.rows.length) {
    throw new Error(`Expected a non-empty version 1 problem catalog in ${directory}`);
  }
  return catalog;
}

export async function readShard(directory, index, kind = "p") {
  const path = join(directory, `${kind}${index}.json`);
  return kind === "s" && !(await statIfPresent(path)) ? {} : readJson(path);
}

export async function writeShard(directory, index, statements, solutions) {
  await writeJson(join(directory, `p${index}.json`), statements);
  if (Object.keys(solutions).length) await writeJson(join(directory, `s${index}.json`), solutions);
}

export function combinedSummary(rows, openRows) {
  const subjects = new Map(rows.map(row => [row[0], row[14]]));
  if (subjects.size !== rows.length) throw new Error("The problem bank contains duplicate IDs.");
  for (const row of openRows) {
    if (!subjects.has(row[0])) subjects.set(row[0], row[14]);
  }
  const summary = { version: 1, openCount: openRows.length, mathematics: 0, physics: 0 };
  for (const subject of subjects.values()) {
    if (subject !== "physics" && subject !== "mathematics") throw new Error(`Unknown subject: ${subject}`);
    summary[subject]++;
  }
  return summary;
}
