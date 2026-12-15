/** Build the static problem bank from a QUABLA olympiad workbook. */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { assertOutside, buildDirectory, compare, openBank, problemBank, root, runCli, sha256, statIfPresent, writeJson } from "./lib/files.mjs";
import { combinedSummary, loadCatalog, shardSize, vocabularies, writeShard } from "./lib/problem-bank.mjs";
import { classify } from "./lib/problem-taxonomy.mjs";
import { openWorkbook, readDrawings, readSheet, sharedStrings, workbookSheets } from "./lib/workbook.mjs";

const defaultWorkbook = join(root, "outputs", "olympiad-bank", "Олимпиадные задачи.xlsx");
const textSheet = "Тексты задач";
const attachmentSheet = "Из вложений";
const sheetLink = /^#?'([^']+)'!\$?[A-Z]+\$?(\d+)$/;
const outside = value => /^https?:\/\//i.test(value ?? "") ? value : "";
const sectionNames = new Map([["Условие", "q"], ["Решение", "s"], ["Ответ", "a"], ["Подсказка", "h"]]);
const parts = ["q", "s", "a", "h"];
const compact = record => Object.fromEntries(Object.entries(record).filter(([, value]) =>
  Array.isArray(value) ? value.length : Boolean(value)));

async function readTexts(book, path, strings) {
  const texts = new Map();
  const references = new Map();
  const links = new Map();
  await readSheet(book, path, strings, (row, values) => {
    const code = values.B;
    if (row < 7 || !code) return;
    const section = sectionNames.get(values.C);
    if (section === "q") {
      references.set(row, code);
      texts.set(code, { q: [], s: [], a: [], h: [], lang: values.H ?? "", license: values.G ?? "", row });
    }
    const item = texts.get(code);
    if (!item) return;
    if (section) item.section = section;
    if (item.section && values.D) item[item.section].push(values.D);
  }, links);
  for (const item of texts.values()) {
    item.source = outside(links.get("I" + item.row));
    item.figSource = outside(links.get("E" + item.row));
    for (const part of parts) item[part] = item[part].join("\n");
    delete item.row;
    delete item.section;
  }
  return { texts, references };
}

async function readGallery(book, path, strings) {
  const labels = new Map();
  const figures = new Map();
  let code = "";
  await readSheet(book, path, strings, (row, values) => {
    if (values.B?.includes("  /  ") && values.D === "К задаче") code = values.B.split("  /  ", 1)[0];
    for (const [letter, column] of [["B", 1], ["D", 3]]) {
      const label = /^Рисунок (\d+)$/.exec(values[letter] ?? "");
      if (code && label) labels.set(`${row + 1}:${column}`, [code, Number(label[1])]);
    }
  });
  await readDrawings(book, path, (row, col, asset) => {
    const label = labels.get(`${row}:${col}`);
    if (!label) return;
    const [code, number] = label;
    if (!figures.has(code)) figures.set(code, []);
    figures.get(code).push([number, asset, 0]);
  });
  return figures;
}

async function readAttachments(book, sheets, strings) {
  const labels = new Map();
  const pdfSheet = sheets.get("Страницы PDF");
  await readSheet(book, pdfSheet, strings, (row, values) => labels.set(row, values.B ?? ""));
  const pages = new Map();
  await readDrawings(book, pdfSheet, (row, _, asset) => {
    const label = labels.get(row - 1) ?? "";
    const separator = "  /  ";
    const delimiter = label.lastIndexOf(separator);
    if (delimiter <= 0) return;
    const file = label.slice(0, delimiter);
    const page = /\d+/.exec(label.slice(delimiter + separator.length));
    if (!page) return;
    if (!pages.has(file)) pages.set(file, new Map());
    pages.get(file).set(Number(page[0]), asset);
  });
  function figureRange(file, value) {
    const numbers = (value?.match(/\d+/g) ?? []).map(Number);
    if (!numbers.length || !pages.has(file)) return [];
    return [...pages.get(file)].filter(([number]) => number >= numbers[0] && number <= numbers.at(-1))
      .sort(([a], [b]) => a - b)
      .map(([number, asset]) => [number, asset, 1]);
  }
  const attachments = new Map();
  await readSheet(book, sheets.get(attachmentSheet), strings, (row, values) => {
    if (row < 7 || !values.F) return;
    const file = values.I ?? "";
    const statement = figureRange(file, values.G);
    const solution = figureRange(file, values.H);
    const solutionPaths = new Set(solution.map(figure => figure[1]));
    attachments.set(row, {
      info: { q: values.F, lang: "uk", file },
      question: statement.filter(figure => !solutionPaths.has(figure[1])),
      shared: statement.filter(figure => solutionPaths.has(figure[1])),
      solution,
    });
  });
  return attachments;
}

function figureNumbers(text) {
  const numbers = new Set();
  for (const [marker] of text.matchAll(/\[[^\]\n]*?(?:рисунок|рисунки|figure)[^\]\n]*?\]/giu)) {
    for (const match of marker.matchAll(/(?:рисун(?:ок|ки)|figure)\s+(\d+)/giu)) numbers.add(Number(match[1]));
  }
  return numbers;
}

function splitFigures(figures, info) {
  const inQuestion = figureNumbers(info.q);
  const inSolution = figureNumbers(info.s + "\n" + info.a);
  const sorted = [...figures].sort((a, b) => a[0] - b[0] || compare(a[1], b[1]));
  return {
    question: sorted.filter(([number]) => inQuestion.has(number) || !inSolution.has(number)),
    solution: sorted.filter(([number]) => inSolution.has(number)),
    shared: [],
  };
}

function makeImageWriter(book, destination) {
  const byPath = new Map();
  const knownFiles = new Set();
  const madeDirectories = new Set();
  return {
    get count() { return knownFiles.size; },
    async render(figures) {
      const result = [];
      for (const [number, source, page] of figures) {
        if (!byPath.has(source)) {
          const bytes = await book.bytes(source);
          const name = sha256(bytes).slice(0, 24) + extname(source).toLowerCase();
          if (!/^\.[a-z0-9]+$/.test(extname(name))) throw new Error(`Invalid image type: ${source}`);
          const prefix = name.slice(0, 2);
          const relative = prefix + "/" + name;
          if (!knownFiles.has(relative)) {
            const directory = join(destination, "images", prefix);
            if (!madeDirectories.has(prefix)) {
              await mkdir(directory, { recursive: true });
              madeDirectories.add(prefix);
            }
            await writeFile(join(directory, name), bytes, { flag: "wx" });
            knownFiles.add(relative);
          }
          byPath.set(source, relative);
        }
        result.push([number, byPath.get(source), page]);
      }
      return result;
    },
  };
}

async function build(book, destination) {
  const [sheets, strings] = await Promise.all([workbookSheets(book), sharedStrings(book)]);
  const [{ texts, references }, gallery, attachments] = await Promise.all([
    readTexts(book, sheets.get(textSheet), strings),
    readGallery(book, sheets.get("Рисунки"), strings),
    readAttachments(book, sheets, strings),
  ]);
  let placements = 0;
  for (const images of gallery.values()) placements += images.length;
  console.log(`Read ${texts.size.toLocaleString("en")} text entries and ${placements.toLocaleString("en")} diagram placements.`);

  const rows = [];
  const links = new Map();
  await readSheet(book, sheets.get("Задачи"), strings, (row, values) => {
    if (row >= 7 && /^[1-5]$/.test(values.B ?? "") && values.C) rows.push([row, values]);
  }, links);
  const images = makeImageWriter(book, destination);
  const ids = new Set();
  const vocab = vocabularies(["contests", "countries", "rounds", "topics", "languages"]);
  const catalog = [];
  const counts = { mathematics: 0, physics: 0, statements: 0, solutions: 0, withFigures: 0, unknownYear: 0, figurePlacements: 0 };
  let problemShard = {};
  let solutionShard = {};
  let shard = 0;
  for (const [row, values] of rows) {
    const link = links.get("L" + row) ?? "";
    const originalSolution = outside(links.get("M" + row));
    const [, sheet, target] = sheetLink.exec(link) ?? [];
    let info = {};
    let pictures = { question: [], solution: [], shared: [] };
    let identity;
    const round = values.I ?? "None";
    const number = values.J ?? "None";
    if (sheet === textSheet) {
      const code = references.get(Number(target));
      if (!code) throw new Error(`Missing text link at workbook row ${row}: ${link}`);
      info = texts.get(code);
      pictures = splitFigures(gallery.get(code) ?? [], info);
      identity = "workbook/" + code;
    } else if (sheet === attachmentSheet) {
      const attachment = attachments.get(Number(target));
      if (!attachment) throw new Error(`Missing attachment at workbook row ${row}: ${link}`);
      info = attachment.info;
      pictures = attachment;
      identity = `attachment/${info.file}/${round}/${number}`;
    } else {
      identity = `link/${link}/${values.E ?? "None"}/${round}/${number}`;
    }
    let id = sha256(identity).slice(0, 18);
    if (ids.has(id)) id = sha256(identity + "/" + row).slice(0, 18);
    if (ids.has(id)) throw new Error(`Duplicate problem ID at workbook row ${row}`);
    ids.add(id);

    const subject = values.C === "Физика" ? "physics" : "mathematics";
    const tags = values.D ?? "";
    const title = values.K ?? "";
    const [topic, subtopic] = classify(subject, tags, title, info.q ?? "");
    const flags = (info.q ? 1 : 0) | (info.s || pictures.solution.length ? 2 : 0)
      | (pictures.question.length || pictures.solution.length || pictures.shared.length ? 4 : 0)
      | (originalSolution ? 8 : 0) | (info.a ? 16 : 0);
    const year = /^\d+$/.test(values.G ?? "") ? Number(values.G) : null;
    catalog.push([
      id, Number(values.B), topic, subtopic, vocab.index("contests", values.E ?? ""),
      vocab.index("countries", values.F ?? ""), year, values.H ?? "", vocab.index("rounds", values.I ?? ""),
      values.J ?? "", title, flags, vocab.index("languages", info.lang ?? ""), vocab.index("topics", tags), subject,
    ]);
    problemShard[id] = compact({
      text: info.q, hint: info.h, source: info.source || outside(link), solutionSource: originalSolution,
      figureSource: info.figSource, sourceName: values.N, license: info.license, file: info.file,
      figures: await images.render(pictures.question), sharedPages: await images.render(pictures.shared),
    });
    const solution = compact({ text: info.s, answer: info.a, figures: await images.render(pictures.solution) });
    if (Object.keys(solution).length) solutionShard[id] = solution;
    counts[subject]++;
    counts.statements += Number(Boolean(flags & 1));
    counts.solutions += Number(Boolean(flags & (2 | 8 | 16)));
    counts.withFigures += Number(Boolean(flags & 4));
    counts.unknownYear += Number(year === null);
    counts.figurePlacements += pictures.question.length + pictures.solution.length;
    if (catalog.length % shardSize === 0) {
      await writeShard(destination, shard++, problemShard, solutionShard);
      problemShard = {};
      solutionShard = {};
    }
  }
  if (!catalog.length || counts.statements !== texts.size + attachments.size) {
    throw new Error("Problem index is inconsistent with the workbook's text worksheets.");
  }
  if (catalog.length % shardSize) await writeShard(destination, shard, problemShard, solutionShard);
  counts.images = images.count;
  await writeJson(join(destination, "catalog.json"), { version: 1, size: shardSize, counts, rows: catalog, ...vocab.toObject() });
  const openRows = (await statIfPresent(join(openBank, "catalog.json"))) ? (await loadCatalog(openBank)).rows : [];
  await writeJson(join(destination, "summary.json"), combinedSummary(catalog, openRows));
  return counts;
}

await runCli(async () => {
  const usage = "Usage: npm run import:problems -- [workbook.xlsx] [--output <directory>]";
  const { values, positionals } = parseArgs({
    options: { help: { type: "boolean", short: "h" }, output: { type: "string", default: problemBank } },
    allowPositionals: true,
  });
  if (values.help) return console.log(usage);
  if (positionals.length > 1) throw new Error(usage);
  const input = resolve(positionals[0] ?? defaultWorkbook);
  const output = resolve(values.output);
  assertOutside(output, input);
  const counts = await buildDirectory(output, async stage => {
    const book = await openWorkbook(input);
    try {
      return await build(book, stage);
    } finally {
      book.close();
    }
  }, { replaceCatalog: true });
  console.log(JSON.stringify(counts, null, 2));
});
