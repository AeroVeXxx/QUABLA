import { posix } from "node:path";
import { buffer } from "node:stream/consumers";
import { StringDecoder } from "node:string_decoder";
import { crc32 } from "node:zlib";
import { SaxesParser } from "saxes";
import yauzl from "yauzl";

const localName = name => name.slice(name.lastIndexOf(":") + 1);
const relationshipId = (attributes, local) =>
  Object.entries(attributes).find(([name]) => name.includes(":") && localName(name) === local)?.[1];

export async function openWorkbook(path) {
  const zip = await yauzl.openPromise(path, { autoClose: false, strictFileNames: true });
  try {
    const parts = new Map();
    for await (const entry of zip.eachEntry()) {
      if (parts.has(entry.fileName)) throw new Error(`Duplicate workbook part: ${entry.fileName}`);
      parts.set(entry.fileName, entry);
    }
    function locate(name) {
      const entry = parts.get(name);
      if (!entry) throw new Error(`Missing workbook part: ${name}`);
      return entry;
    }
    return {
      has: name => parts.has(name),
      async bytes(name) {
        const entry = locate(name);
        const data = await buffer(await zip.openReadStreamPromise(entry));
        if (crc32(data) !== entry.crc32) throw new Error(`Invalid checksum: ${name}`);
        return data;
      },
      async xml(name, handlers) {
        const entry = locate(name);
        const input = await zip.openReadStreamPromise(entry);
        const decoder = new StringDecoder("utf8");
        const parser = new SaxesParser();
        parser.on("doctype", () => { throw new Error(`Unexpected XML document type in ${name}`); });
        if (handlers.open) parser.on("opentag", tag => handlers.open(localName(tag.name), tag.attributes));
        if (handlers.close) parser.on("closetag", tag => handlers.close(localName(tag.name)));
        if (handlers.text) {
          parser.on("text", handlers.text);
          parser.on("cdata", handlers.text);
        }
        let checksum = 0;
        for await (const chunk of input) {
          checksum = crc32(chunk, checksum);
          parser.write(decoder.write(chunk));
        }
        parser.write(decoder.end()).close();
        if (checksum !== entry.crc32) throw new Error(`Invalid checksum: ${name}`);
      },
      close: () => zip.close(),
    };
  } catch (error) {
    zip.close();
    throw error;
  }
}

function partPath(source, target) {
  const path = target.startsWith("/") ? posix.normalize(target.slice(1)) : posix.join(posix.dirname(source), target);
  if (!path.startsWith("xl/") || path.includes("\\") || path.includes(":")) {
    throw new Error(`Unexpected workbook relationship: ${target}`);
  }
  return path;
}

async function relationships(book, source) {
  const path = posix.join(posix.dirname(source), "_rels", posix.basename(source) + ".rels");
  const entries = new Map();
  if (book.has(path)) {
    await book.xml(path, {
      open(name, attributes) {
        if (name === "Relationship") entries.set(attributes.Id, attributes);
      },
    });
  }
  return entries;
}

export async function workbookSheets(book) {
  const source = "xl/workbook.xml";
  const targets = await relationships(book, source);
  const paths = new Map();
  await book.xml(source, {
    open(name, attributes) {
      if (name !== "sheet") return;
      const target = targets.get(relationshipId(attributes, "id"));
      if (target?.Target) paths.set(attributes.name, partPath(source, target.Target));
    },
  });
  return paths;
}

export async function sharedStrings(book) {
  const strings = [];
  const path = "xl/sharedStrings.xml";
  if (!book.has(path)) return strings;
  let value = null;
  await book.xml(path, {
    open(name) {
      if (name === "si") value = "";
    },
    text(chunk) {
      if (value !== null) value += chunk;
    },
    close(name) {
      if (name === "si") {
        strings.push(value);
        value = null;
      }
    },
  });
  return strings;
}

export async function readSheet(book, path, strings, onRow, links) {
  if (!path) throw new Error("A required worksheet is missing from the workbook.");
  const targets = links ? await relationships(book, path) : null;
  let row, rowNumber, cell, field;
  await book.xml(path, {
    open(name, attributes) {
      if (name === "row") {
        rowNumber = Number(attributes.r);
        row = {};
      } else if (name === "c" && row) {
        cell = { address: attributes.r, type: attributes.t, value: "", formula: "", inline: "" };
      } else if (cell && name === "is") {
        field = "inline";
      } else if (cell && name === "v") {
        field = "value";
      } else if (cell && links && name === "f") {
        field = "formula";
      } else if (links && name === "hyperlink") {
        const url = targets.get(relationshipId(attributes, "id"))?.Target || attributes.location;
        if (url) links.set(attributes.ref, url);
      }
    },
    text(chunk) {
      if (field) cell[field] += chunk;
    },
    close(name) {
      if (field && (name === "is" || name === "v" || name === "f")) field = undefined;
      if (name === "c" && cell) {
        let value = cell.value;
        if (cell.type === "inlineStr") value = cell.inline;
        if (cell.type === "s") {
          value = strings[Number(cell.value)];
          if (value === undefined) throw new Error(`Missing shared string at ${path} / ${cell.address}`);
        }
        const [, column] = /^([A-Z]+)\d+$/.exec(cell.address) ?? [];
        if (!column) throw new Error(`Invalid worksheet cell: ${cell.address}`);
        if (value) row[column] = value;
        if (links && cell.formula) {
          const match = /^(?:_xlfn\.)?HYPERLINK\("((?:[^"]|"")*)"/i.exec(cell.formula);
          if (match) links.set(cell.address, match[1].replaceAll('""', '"'));
        }
        cell = undefined;
      } else if (name === "row" && row) {
        onRow(rowNumber, row);
        row = undefined;
      }
    },
  });
}

export async function readDrawings(book, sheet, onImage) {
  const drawingParts = await relationships(book, sheet);
  for (const drawing of drawingParts.values()) {
    if (!drawing.Type?.endsWith("/drawing") || drawing.TargetMode === "External") continue;
    const name = partPath(sheet, drawing.Target);
    const images = await relationships(book, name);
    let anchor;
    let inOrigin = false;
    let field;
    await book.xml(name, {
      open(tag, attributes) {
        if (tag === "oneCellAnchor" || tag === "twoCellAnchor") anchor = { row: "", col: "" };
        if (!anchor) return;
        if (tag === "from") inOrigin = true;
        if (inOrigin && (tag === "row" || tag === "col")) field = tag;
        if (tag === "blip") anchor.image = images.get(relationshipId(attributes, "embed"));
      },
      text(chunk) {
        if (field) anchor[field] += chunk;
      },
      close(tag) {
        if (tag === field) field = undefined;
        if (tag === "from") inOrigin = false;
        if (anchor && (tag === "oneCellAnchor" || tag === "twoCellAnchor")) {
          const { row, col, image } = anchor;
          if (row && col && image?.Target && image.TargetMode !== "External") {
            const path = partPath(name, image.Target);
            if (!path.startsWith("xl/media/")) throw new Error(`Unexpected image path: ${path}`);
            onImage(Number(row) + 1, Number(col), path);
          }
          anchor = undefined;
        }
      },
    });
  }
}
