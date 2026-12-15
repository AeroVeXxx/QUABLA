/** Small table builders used to change an existing variable font without dropping its variation data. */
import { compare } from "./files.mjs";

export function words(...values) {
  const bytes = Buffer.alloc(values.length * 2);
  values.forEach((value, index) => bytes.writeUInt16BE(value & 0xffff, index * 2));
  return bytes;
}

export function readTables(font) {
  const tables = new Map();
  const count = font.readUInt16BE(4);
  for (let index = 0; index < count; index++) {
    const entry = 12 + 16 * index;
    const tag = font.toString("ascii", entry, entry + 4);
    const start = font.readUInt32BE(entry + 8);
    const size = font.readUInt32BE(entry + 12);
    if (start + size > font.length) throw new Error(`Invalid TrueType table: ${tag}`);
    tables.set(tag, Buffer.from(font.subarray(start, start + size)));
  }
  return tables;
}

function checksum(bytes) {
  let sum = 0;
  for (let index = 0; index < bytes.length; index += 4) sum = (sum + bytes.readUInt32BE(index)) >>> 0;
  return sum;
}

export function encodeFont(tables) {
  const sorted = [...tables].sort(([a], [b]) => compare(a, b));
  const count = sorted.length;
  const power = Math.floor(Math.log2(count));
  const header = 12 + count * 16;
  const align = size => Math.ceil(size / 4) * 4;
  const font = Buffer.alloc(sorted.reduce((total, [, data]) => total + align(data.length), header));
  font.writeUInt32BE(0x10000, 0);
  font.writeUInt16BE(count, 4);
  font.writeUInt16BE(16 * 2 ** power, 6);
  font.writeUInt16BE(power, 8);
  font.writeUInt16BE(count * 16 - 16 * 2 ** power, 10);
  let start = header;
  let head;
  sorted.forEach(([tag, bytes], index) => {
    const record = 12 + index * 16;
    bytes.copy(font, start);
    if (tag === "head") {
      head = start;
      font.writeUInt32BE(0, head + 8);
    }
    const end = start + align(bytes.length);
    font.write(tag, record, 4, "ascii");
    font.writeUInt32BE(checksum(font.subarray(start, end)), record + 4);
    font.writeUInt32BE(start, record + 8);
    font.writeUInt32BE(bytes.length, record + 12);
    start = end;
  });
  if (head === undefined) throw new Error("Missing TrueType head table.");
  font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, head + 8);
  return font;
}

export function bmpCmap(mapping) {
  const points = Object.entries(mapping).map(([code, glyph]) => [Number(code), glyph]).sort(([a], [b]) => a - b);
  const groups = [];
  for (const [code, glyph] of points) {
    if (code < 0 || code >= 0xffff) throw new Error("Expected a BMP character map for the pinned Onest font.");
    const delta = (glyph - code) & 0xffff;
    const previous = groups.at(-1);
    if (previous && previous.end + 1 === code && previous.delta === delta) previous.end = code;
    else groups.push({ start: code, end: code, delta });
  }
  groups.push({ start: 0xffff, end: 0xffff, delta: 1 });
  const count = groups.length;
  const power = Math.floor(Math.log2(count));
  const format4 = words(
    4, 16 + count * 8, 0, 2 * count, 2 * 2 ** power, power, 2 * count - 2 * 2 ** power,
    ...groups.map(group => group.end), 0, ...groups.map(group => group.start),
    ...groups.map(group => group.delta), ...groups.map(() => 0),
  );
  // Unicode and Windows both refer to this BMP format 4 subtable.
  return Buffer.concat([words(0, 2, 0, 3, 0, 20, 3, 1, 0, 20), format4]);
}

export function readNames(table) {
  if (table.readUInt16BE(0) !== 0) throw new Error("Expected format 0 in the TrueType name table.");
  const count = table.readUInt16BE(2);
  const storage = table.readUInt16BE(4);
  return Array.from({ length: count }, (_, index) => {
    const offset = 6 + index * 12;
    const bytes = table.readUInt16BE(offset + 8);
    const start = storage + table.readUInt16BE(offset + 10);
    return {
      platform: table.readUInt16BE(offset), encoding: table.readUInt16BE(offset + 2),
      language: table.readUInt16BE(offset + 4), id: table.readUInt16BE(offset + 6),
      data: table.subarray(start, start + bytes),
    };
  });
}

export function encodeNames(names) {
  const records = [];
  const payload = [];
  const offsets = new Map();
  let offset = 0;
  for (const { platform, encoding, language, id, data } of names) {
    const key = data.toString("hex");
    if (!offsets.has(key)) {
      offsets.set(key, offset);
      payload.push(data);
      offset += data.length;
    }
    records.push(words(platform, encoding, language, id, data.length, offsets.get(key)));
  }
  return Buffer.concat([words(0, names.length, 6 + 12 * names.length), ...records, ...payload]);
}

export function pairKerning(glyphs, pairs) {
  const indices = new Map(glyphs.map((glyph, index) => [glyph.name, index]));
  const byLeft = new Map();
  for (const [left, right, advance] of pairs) {
    const first = indices.get(left);
    if (!byLeft.has(first)) byLeft.set(first, []);
    byLeft.get(first).push([indices.get(right), advance]);
  }
  const sets = [...byLeft].sort(([a], [b]) => a - b);
  const glyphSets = sets.map(([, rights]) => words(rights.length, ...rights.sort(([a], [b]) => a - b).flat()));
  let offset = 10 + 2 * sets.length;
  const offsets = glyphSets.map(set => {
    const start = offset;
    offset += set.length;
    return start;
  });

  // Pair positioning format 1, with an XAdvance adjustment for the left glyph.
  const coverage = words(1, sets.length, ...sets.map(([left]) => left));
  const subtable = Buffer.concat([words(1, offset, 4, 0, sets.length, ...offsets), ...glyphSets, coverage]);
  const lookups = Buffer.concat([words(1, 4, 2, 0, 1, 8), subtable]);
  const features = Buffer.concat([words(1), Buffer.from("kern"), words(8, 0, 1, 0)]);
  const scripts = Buffer.concat([words(1), Buffer.from("DFLT"), words(8, 4, 0, 0, 0xffff, 1, 0)]);
  return Buffer.concat([words(1, 0, 10, 10 + scripts.length, 10 + scripts.length + features.length), scripts, features, lookups]);
}
