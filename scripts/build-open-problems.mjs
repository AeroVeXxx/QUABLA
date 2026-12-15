/** Build the redistributable 1,000-problem collection. */
import { copyFile, cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { assertOutside, buildDirectory, compare, openBank, problemBank, runCli, withLock, writeJson } from "./lib/files.mjs";
import { pagePng, withPdf, withPdfium } from "./lib/pdf.mjs";
import { loadCatalog, readShard, shardSize, vocabularies, writeShard } from "./lib/problem-bank.mjs";

const collectionSize = 1000;
const nzUrl = "https://www.mathsolympiad.org.nz/competitions/nzmo/files/problems.php";
const fyUrl = year => "https://fyziklani.org/download/" + year + "/solutions.pdf";
const benchUrl = "https://huggingface.co/datasets/nvidia/Nemotron-IMO-Bench";
const licenseBy = "https://creativecommons.org/licenses/by/4.0/";
const licenseSa = "https://creativecommons.org/licenses/by-sa/3.0/";
const numbered = /^[ \t]*(\d{1,2})\.[ \t]+(.*?)(?=^[ \t]*\d{1,2}\.[ \t]+|(?![\s\S]))/gms;
const archiveImage = /^[a-f0-9]{2}\/[a-f0-9]{24}\.(?:png|jpe?g)$/i;
const years = (first, last, fn) => Array.from({ length: last - first + 1 }, (_, index) => fn(first + index));

// These booklets include the organizer's CC BY-SA 3.0 notice.
const licensedPapers = new Map([
  ["Fyziklani", new Set([...years(2011, 2017, year => "https://fyziklani.org/download/" + year + "/reseni.pdf"), ...years(2018, 2026, fyUrl)])],
  ["Physics Brawl Online", new Set(years(2012, 2025, year => "https://physicsbrawl.org/download/" + year + "/solutions.pdf"))],
]);

// Reviewed NZMO questions, with their topics and any manually checked figure crops.
const nzSelection = [
  [2021, 1, { 1: "counting", 6: "invariants", 8: "graphs" }],
  [2021, 2, { 3: "primes" }],
  [2022, 1, { 2: "invariants", 4: "invariants", 5: "counting", 6: "divisibility", 7: "triangles" }],
  [2023, 1, { 1: "graphs" }],
  [2024, 1, { 1: "equations", 3: "coordinates", 4: "counting", 5: "equations", 7: "counting" }],
  [2024, 2, { 1: "invariants", 4: "divisibility" }],
  [2025, 1, { 1: "divisibility", 4: "counting", 7: "triangles" }],
  [2025, 2, { 1: "coordinates" }],
  [2026, 1, { 2: "circles", 4: "graphs", 6: "triangles", 7: "counting" }],
];
const nzTaxonomy = {
  counting: ["discrete", "Counting"], invariants: ["discrete", "Invariants and parity"],
  graphs: ["discrete", "Graph theory"], primes: ["number", "Prime numbers"],
  divisibility: ["number", "Divisibility"], triangles: ["geometry", "Triangles"],
  circles: ["geometry", "Circles"], coordinates: ["geometry", "Plane geometry"],
  equations: ["algebra", "Equations"],
};
const nzCrops = new Map([
  ["nzmo-2026-r1-7", { left: 644, top: 700, width: 594, height: 408 }],
  ["nzmo-2024-r1-4", { left: 810, top: 1616, width: 250, height: 114 }],
]);
const gridStatement = String.raw`An $a \times b$ square grid has $ab$ vertices (points at the corners of the squares) and $2ab-a-b$ edges joining the vertices. We draw $n$ straight lines crossing some edges of the grid. The lines could be parallel to the sides of the grid, or at an angle. If a line only touches an edge at a vertex, it does not count as “crossing” that edge. Find, in terms of $a$ and $b$, the minimum value of $n$ such that it is possible to draw the lines in such a way that each edge in the grid is crossed at least once.

For example, the below is an example of a line through a $4 \times 3$ grid, along with the edges it “crosses”.

[Figure 1]`;

function cleanStatement(text) {
  return text.replace(/^[ \t]*(?:www\.)?mathsolympiad\.org\.nz[ \t]*$/gm, "")
    .replace(/^[ \t]*\d+[ \t]*$/gm, "").trim()
    .replace(/[\u00ad\ufffe][ \t]*\r?\n[ \t]*/gu, "")
    .replace(/(sheets?)\ufffethick/gu, "$1-thick").replaceAll("\ufffe", "")
    .replaceAll("∠AF D", "∠AFD").replaceAll("XY .", "XY.")
    .replace(/\$(?=\d)/g, "\\$")
    .replace(/\r?\n[ \t]*(?=•|\([a-z]\)|For example,)/g, "\n\n")
    .split(/\n\s*\n/).map(block => block.trim().replace(/\s+/gu, " ")).filter(Boolean).join("\n\n");
}

async function newZealand(papers, output) {
  return withPdfium(async library => {
    const records = [];
    for (const [year, round, selected] of nzSelection) {
      const input = join(papers, "nz-" + year + "-" + round + ".pdf");
      await withPdf(library, input, async pdf => {
        const problems = new Map();
        for (let pageIndex = 1; pageIndex < pdf.getPageCount(); pageIndex++) {
          const page = pdf.getPage(pageIndex);
          try {
            for (const [, number, text] of page.getText().matchAll(numbered)) {
              problems.set(Number(number), [pageIndex + 1, cleanStatement(text)]);
            }
          } finally {
            page.close();
          }
        }
        for (const [keyNumber, subtopic] of Object.entries(selected)) {
          const number = Number(keyNumber);
          const key = "nzmo-" + year + "-r" + round + "-" + number;
          const [page, statement] = problems.get(number) ?? [];
          if (!statement || statement.length < 45 || statement.includes("\ufffd")) {
            throw new Error("Could not extract a complete statement for " + key);
          }
          const [topic, tags] = nzTaxonomy[subtopic];
          const data = {
            text: statement,
            source: nzUrl + "?round=" + round + "&year=" + year + "#page=" + page,
            sourceName: "New Zealand Mathematical Olympiad Committee (NZMOC)",
            license: "CC BY 4.0",
            licenseLink: licenseBy,
            solutionSource: nzUrl + "?round=" + round + "&type=solutions&year=" + year,
          };
          const crop = nzCrops.get(key);
          if (crop) {
            const image = join(output, "images", key + ".png");
            await mkdir(dirname(image), { recursive: true });
            await writeFile(image, await pagePng(pdf, page, 3, crop));
            data.figures = [[1, "open/images/" + key + ".png", 0]];
            data.text = key === "nzmo-2026-r1-7" ? gridStatement : statement.replace(
              "A positive integer n is called", "\n\n[Figure 1]\n\nA positive integer n is called",
            );
          }
          const level = key === "nzmo-2026-r1-7" ? 5 : round === 2 || number >= 6 ? 4 : number <= 2 ? 2 : 3;
          const row = [
            key, level, topic, subtopic, "New Zealand Mathematical Olympiad", "Новая Зеландия",
            year, "", "Round " + round, keyNumber, "", 1 | 8 | (crop ? 4 : 0), "en", tags, "mathematics",
          ];
          records.push([row, data, {}]);
        }
      });
    }
    return records;
  });
}

function newFykos() {
  const choices = [
    [2026, "summer drink", "fluids", "hydrostatics", "Hydrostatics",
      String.raw`Consider a cylindrical glass with an internal radius of $R = 3.0\,\mathrm{cm}$ and an ice cube with a side length of $a = 2.5\,\mathrm{cm}$ floating on the surface. The height of the liquid level, including the floating ice, is $h = 10\,\mathrm{cm}$. By how many centimeters will the level change once the ice cube has completely melted? Provide a positive value if the level increases and a negative value if it decreases.

Vlado thought that he got lemonade with more ice than water. He was wrong.`],
    [2025, "quick pasta", "thermal", "heat", "Heat transfer",
      String.raw`Honza is cooking pasta for dinner in his dorm room. He has at his disposal a cooker of power $P_1 = 1\,200\,\mathrm{W}$ and a kettle of power $P_2 = 2\,200\,\mathrm{W}$. What is the shortest time in which he is able to heat half a liter of water from $20\,^{\circ}\mathrm{C}$ to $100\,^{\circ}\mathrm{C}$?

Honza was in a hurry to get dinner ready.`],
  ];
  return choices.map(([year, title, topic, subtopic, tags, text]) => {
    const source = fyUrl(year) + "#page=3";
    return [
      ["fyziklani-" + year + "-aa", 2, topic, subtopic, "Fyziklani", "Чехия", year, "", "Командный тур", "AA", title, 9, "en", tags, "physics"],
      { text, source, sourceName: "FYKOS", license: "CC BY-SA 3.0", licenseLink: licenseSa, solutionSource: source },
      {},
    ];
  });
}

const benchTopics = {
  algebra: ["algebra", [
    ["polynomials", /\bpolynomials?\b/i],
    ["inequalities", /\b(?:inequalit\w+|positive real numbers)\b.*(?:\\(?:ge|le)[qslant]*\b|[<>])/is],
    ["sequences", /\b(?:sequences?|recurrence)\b/i], ["equations", /\b(?:equations?|functions?)\b/i],
  ]],
  combinatorics: ["discrete", [
    ["graphs", /\b(?:graphs?|vertices|edges|tournaments?)\b/i], ["invariants", /\b(?:invariants?|parity)\b/i],
    ["counting", /\b(?:number of ways|how many|count|permutations?)\b/i],
  ]],
  geometry: ["geometry", [
    ["circles", /\b(?:circles?|circumcircles?|incircles?|tangen\w+|concyclic)\b/i],
    ["triangles", /\b(?:triangles?|orthocenter|centroid|incenter|circumcenter)\b/i],
    ["coordinates", /\b(?:coordinates?|vectors?)\b/i],
  ]],
  "number theory": ["number", [
    ["primes", /\bprimes?\b/i],
    ["divisibility", /\b(?:divisib\w*|multiples?|divisors?|modulo|congruen\w*)\b|\\(?:bmod|pmod)\b/i],
  ]],
};

async function nemotronMath(papers) {
  const source = await readFile(join(papers, "nemotron-imo-bench.jsonl"), "utf8");
  const items = source.split(/\r?\n/).flatMap((line, index) => line.trim() ? [[JSON.parse(line), index + 1]] : []);
  if (items.length !== 200 || new Set(items.map(([item]) => item.id)).size !== 200) {
    throw new Error("Expected the 200 original Nemotron-IMO-Bench problems.");
  }
  return items.map(([item, line]) => {
    const { id, problem: text, proof, subject } = item;
    const choices = Object.hasOwn(benchTopics, subject) ? benchTopics[subject] : null;
    if (!id || !text?.trim() || !proof?.trim() || !choices) throw new Error("Incomplete Nemotron-IMO-Bench problem: " + id);
    const [topic, patterns] = choices;
    const subtopic = patterns.find(([, pattern]) => pattern.test(text))?.[0] ?? "general";
    const row = [
      "nemotron-imo-" + id.toLowerCase(), 5, topic, subtopic, "Nemotron-IMO-Bench", "", 2026, "",
      "Тренировочная подборка · год публикации сборника", id, "", 3,
      "en", subject[0].toUpperCase() + subject.slice(1), "mathematics",
    ];
    const data = {
      text, source: benchUrl + "/blob/main/data/test.jsonl#L" + line,
      sourceName: "NVIDIA and Titu Andreescu", license: "CC BY 4.0", licenseLink: licenseBy,
    };
    return [row, data, { text: proof }];
  });
}

const vocabSlots = [[4, "contests"], [5, "countries"], [8, "rounds"], [12, "languages"], [13, "topics"]];
async function archivedFykos(bank) {
  const catalog = await loadCatalog(bank);
  const candidates = [];
  for (let start = 0; start < catalog.rows.length; start += catalog.size) {
    const rows = catalog.rows.slice(start, start + catalog.size)
      .filter(row => (row[11] & 1) && licensedPapers.has(catalog.contests[row[4]]));
    if (!rows.length) continue;
    const shard = start / catalog.size;
    const [statements, solutions] = await Promise.all([readShard(bank, shard), readShard(bank, shard, "s")]);
    for (const row of rows) {
      const { [row[0]]: original } = statements;
      if (!original?.text || !licensedPapers.get(catalog.contests[row[4]]).has(original.source?.split("#", 1)[0])) continue;
      const copy = [...row];
      for (const [slot, field] of vocabSlots) copy[slot] = catalog[field][row[slot]];
      const statement = { ...original, sourceName: "FYKOS", license: "CC BY-SA 3.0", licenseLink: licenseSa };
      if (!statement.solutionSource) {
        statement.solutionSource = statement.source;
        copy[11] |= 8;
      }
      candidates.push([copy, statement, { ...solutions[row[0]] }]);
    }
  }
  return candidates;
}

function selectPhysics(candidates, additions) {
  const preferred = row => row[4] === "Fyziklani" && row[6] >= 2022;
  candidates.sort(([a], [b]) => Number(preferred(b)) - Number(preferred(a))
    || (b[11] & 4) - (a[11] & 4) || b[6] - a[6] || compare(a[0], b[0]));
  const compactText = ([, statement]) => statement.text.replace(/\s+/gu, "");
  const seen = new Set(additions.map(compactText));
  const remaining = collectionSize - additions.length;
  const selected = [];
  for (const task of candidates) {
    const text = compactText(task);
    if (seen.has(text)) continue;
    seen.add(text);
    selected.push(task);
    if (selected.length === remaining) return selected;
  }
  throw new Error("Could only find " + selected.length + " of " + remaining + " distinct physics problems.");
}

async function copyFigures(tasks, bank, output) {
  const copied = new Set();
  for (const [, ...records] of tasks) {
    for (const record of records) {
      if (!record.figures?.length) continue;
      const figures = [];
      for (const [number, path, page] of record.figures) {
        if (!archiveImage.test(path)) throw new Error("Unexpected archived illustration: " + path);
        if (!copied.has(path)) {
          const destination = join(output, "images", path);
          await mkdir(dirname(destination), { recursive: true });
          await copyFile(join(bank, "images", path), destination);
          copied.add(path);
        }
        figures.push([number, "open/images/" + path, page]);
      }
      record.figures = figures;
    }
  }
}

async function build(papers, bank, stage) {
  const inputs = await Promise.allSettled([newZealand(papers, stage), nemotronMath(papers), archivedFykos(bank)]);
  const [nz, math, candidates] = inputs.map(input => {
    if (input.status === "rejected") throw input.reason;
    return input.value;
  });
  const additions = [...nz, ...newFykos(), ...math];
  const physics = selectPhysics(candidates, additions);
  await copyFigures(physics, bank, stage);
  const tasks = [...additions, ...physics];
  if (new Set(tasks.map(([row]) => row[0])).size !== collectionSize) {
    throw new Error("The open collection must contain 1,000 unique problem IDs.");
  }
  tasks.sort(([a], [b]) => a[1] - b[1] || b[6] - a[6] || compare(a[4], b[4]) || compare(a[0], b[0]));
  const vocab = vocabularies(vocabSlots.map(([, field]) => field));
  for (const [row] of tasks) {
    for (const [slot, field] of vocabSlots) row[slot] = vocab.index(field, row[slot]);
  }
  for (let start = 0; start < tasks.length; start += shardSize) {
    const shard = tasks.slice(start, start + shardSize);
    const statements = Object.fromEntries(shard.map(([row, data]) => [row[0], data]));
    const solutions = Object.fromEntries(shard.filter(([, , solution]) => Object.keys(solution).length)
      .map(([row, , solution]) => [row[0], solution]));
    await writeShard(stage, start / shardSize, statements, solutions);
  }
  await writeJson(join(stage, "catalog.json"), {
    version: 1, size: shardSize, rows: tasks.map(([row]) => row), added: additions.map(([row]) => row[0]), ...vocab.toObject(),
  });
}

await runCli(async () => {
  const usage = "Usage: npm run build:open-problems -- <papers-directory> [--bank <directory>] [--output <directory>]";
  const { values, positionals } = parseArgs({
    options: {
      help: { type: "boolean", short: "h" },
      bank: { type: "string", default: problemBank },
      output: { type: "string", default: openBank },
    },
    allowPositionals: true,
  });
  if (values.help) return console.log(usage);
  if (positionals.length !== 1) throw new Error(usage);
  const papers = resolve(positionals[0]);
  const bank = resolve(values.bank);
  const output = resolve(values.output);
  assertOutside(output, papers);
  assertOutside(output, bank);
  assertOutside(bank, output);
  await withLock(bank, () => buildDirectory(output, async (stage, existing) => {
    if (existing) {
      for (const name of await readdir(output)) {
        if (!/^(?:catalog\.json|[ps]\d+\.json|images)$/.test(name)) {
          await cp(join(output, name), join(stage, name), { recursive: true });
        }
      }
    }
    await build(papers, bank, stage);
  }, { replaceCatalog: true }));
  console.log("Bundled " + collectionSize.toLocaleString("en") + " original problems.");
});
