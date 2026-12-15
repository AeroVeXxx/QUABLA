/** Build the original display face and adapt the pinned Onest interface face. */
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import editor from "fonteditor-core";
import subsetFont from "subset-font";
import { compress } from "woff2-encoder";
import { root, runCli, sha256, withLock, writeAtomic } from "./lib/files.mjs";
import outlines from "./lib/quabla-display-outlines.mjs";
import { bmpCmap, encodeFont, encodeNames, pairKerning, readNames, readTables } from "./lib/truetype.mjs";

const timestamp = Date.UTC(2026, 2, 3, 8);
const sourceFiles = {
  "Onest.ttf": "966c5c29b4755da84b6854d5c21dd4eaa2420225d0e9874de602de176d4a9f31",
  "Onest-OFL.txt": "071195d8806e226faeee60259c28ca67b458227af5195a73f5cfcab06e3003bc",
};
const displayPairs = [
  ["Q", "u", -11], ["u", "a", -14], ["a", "b", -12], ["b", "l", -17], ["l", "a", -14],
  ["Q", "U", -10], ["U", "A", -12], ["A", "B", -11], ["B", "L", -8], ["L", "A", -8],
  ["A", "V", -45], ["V", "A", -45], ["T", "A", -46], ["W", "A", -36], ["Y", "O", -34],
];
const interfaceNames = new Map([
  [1, "Quabla Interface"], [3, "QUABLA Quabla Interface 1.0"], [4, "Quabla Interface"],
  [6, "QuablaInterface-Regular"], [16, "Quabla Interface"], [21, "Quabla Interface"], [25, "QuablaInterface"],
]);
const copyright = "Copyright 2026 QUABLA for interface adaptations.";
const digitNames = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const characterRanges = [
  [0x20, 0x024f], [0x0300, 0x052f], [0x1c80, 0x1c8a], [0x1e00, 0x1eff],
  [0x2000, 0x206f], [0x20a0, 0x218f], [0x2190, 0x22ff],
];

async function displayFont() {
  const font = new editor.Font();
  const data = font.get();
  data.glyf = outlines.map(([name, code, advanceWidth, outline]) => {
    const contours = outline.map(contour => contour.map(([x, y, off]) => ({ x, y, onCurve: off !== 0 })));
    const leftSideBearing = contours.length ? Math.min(...contours.flat().map(point => point.x)) : 0;
    return { name, unicode: code === null ? [] : [code], advanceWidth, leftSideBearing, contours };
  });
  data.name = {
    copyright: "Copyright 2026 QUABLA. Original display outlines.",
    fontFamily: "Quabla Display", fontSubFamily: "Regular",
    uniqueSubFamily: "QUABLA Quabla Display 1.1", fullName: "Quabla Display",
    postScriptName: "QuablaDisplay-Regular", version: "Version 1.100",
  };
  Object.assign(data.head, { unitsPerEm: 1000, flags: 2051, created: timestamp, modified: timestamp, lowestRecPPEM: 3 });
  Object.assign(data.hhea, { ascent: 785, descent: -170, lineGap: 0 });
  Object.assign(data.post, { underlinePosition: 0, underlineThickness: 0 });
  Object.assign(data["OS/2"], {
    version: 3, sTypoAscender: 785, sTypoDescender: -170, sTypoLineGap: 0, usWinAscent: 805, usWinDescent: 180,
    sCapHeight: 690, sxHeight: 0, usWeightClass: 400, usWidthClass: 5, fsType: 4, fsSelection: 0, achVendID: "????",
  });
  data.GPOS = pairKerning(data.glyf, displayPairs);
  return compress(font.write({
    type: "ttf", toBuffer: true, kerning: true,
    support: { hhea: { ascent: 785, descent: -170, lineGap: 0 }, "OS/2": { sCapHeight: 690 } },
  }));
}

function interfaceCharacterMap(source) {
  const { glyf, cmap } = editor.createFont(source, { type: "ttf" }).get();
  const names = new Map(glyf.map((glyph, index) => [glyph.name, index]));
  // Plain digits use tabular widths. The upstream OpenType features keep the alternate glyphs.
  digitNames.forEach((name, index) => {
    const glyph = names.get(name + ".tf");
    if (!glyph) throw new Error(`Missing tabular digit in Onest: ${name}`);
    cmap[48 + index] = glyph;
  });
  return cmap;
}

function setNames(table) {
  const names = readNames(table);
  for (const name of names) {
    if (name.id !== 0 && !interfaceNames.has(name.id)) continue;
    const encode = text => name.platform === 0 || name.platform === 3
      ? Buffer.from(text, "utf16le").swap16() : Buffer.from(text, "ascii");
    name.data = name.id === 0 ? Buffer.concat([name.data, encode("\n" + copyright)]) : encode(interfaceNames.get(name.id));
  }
  return encodeNames(names);
}

async function interfaceFont(source) {
  const tables = readTables(source);
  const mapping = interfaceCharacterMap(source);
  tables.set("cmap", bmpCmap(mapping));
  const codePoints = Object.keys(mapping).map(Number)
    .filter(code => characterRanges.some(([first, last]) => code >= first && code <= last));
  const subset = await subsetFont(encodeFont(tables), String.fromCodePoint(...codePoints), {
    targetFormat: "sfnt",
    preserveNameIds: [...new Set(readNames(tables.get("name")).map(name => name.id))],
    variationAxes: { wght: { min: 350, default: 450, max: 850 } },
  });
  const result = readTables(subset);
  const { cmap } = editor.createFont(subset, { type: "ttf" }).get();
  const hmtx = result.get("hmtx");
  const metricCount = result.get("hhea").readUInt16BE(34);
  const space = cmap[32];
  if (!space || space >= metricCount) throw new Error("The interface subset needs a separate metric for the space glyph.");
  hmtx.writeUInt16BE(hmtx.readUInt16BE(4 * space) - 12, 4 * space);
  result.set("name", setNames(result.get("name")));
  return compress(encodeFont(result));
}

await runCli(async () => {
  const usage = "Usage: npm run build:brand-fonts -- <Onest-source-directory> [--output <directory>]";
  const { values, positionals } = parseArgs({
    options: { help: { type: "boolean", short: "h" }, output: { type: "string", default: join(root, "assets", "fonts") } },
    allowPositionals: true,
  });
  if (values.help) return console.log(usage);
  if (positionals.length !== 1) throw new Error(usage);
  const source = resolve(positionals[0]);
  const output = resolve(values.output);
  const [original, originalLicense] = await Promise.all(Object.entries(sourceFiles).map(async ([name, hash]) => {
    const bytes = await readFile(join(source, name));
    if (sha256(bytes) !== hash) throw new Error(`Expected the pinned Onest source for ${name}`);
    return bytes;
  }));
  const [display, interfaceFace] = await Promise.all([displayFont(), interfaceFont(original)]);
  const license = originalLicense.toString("utf8").replace(/\r\n/g, "\n");
  const endOfLine = license.indexOf("\n");
  const derivativeLicense = license.slice(0, endOfLine + 1) + copyright + "\n" + license.slice(endOfLine + 1);
  await withLock(output, async () => {
    await mkdir(output, { recursive: true });
    await writeAtomic(join(output, "quabla-display.woff2"), display);
    await writeAtomic(join(output, "quabla-interface.woff2"), interfaceFace);
    await writeAtomic(join(output, "quabla-interface-OFL.txt"), derivativeLicense);
  });
  console.log(`Built Quabla Display and Quabla Interface in ${output}`);
});
