/** The six-letter QUABLA signature, designed on a 1000-unit em. */
import { join } from "node:path";
import editor from "fonteditor-core";
import { compress } from "woff2-encoder";
import { root, runCli, writeAtomic } from "./lib/files.mjs";
import { pairKerning } from "./lib/truetype.mjs";

// Each contour starts on the curve. A four-number segment adds a quadratic
// control point and its endpoint. Counters wind in the opposite direction.
const letters = {
  Q: [741, [
    [[356, -11], [208, -11, 122, 91], [38, 190, 38, 346], [38, 504, 123, 602],
      [210, 701, 356, 701], [506, 701, 591, 602], [678, 504, 678, 346],
      [678, 191, 592, 91], [506, -11, 356, -11]],
    [[356, 77], [464, 77, 521, 150], [575, 222, 575, 346], [575, 470, 521, 541],
      [464, 615, 356, 615], [251, 615, 194, 541], [141, 470, 141, 346],
      [141, 222, 194, 150], [251, 77, 356, 77]],
    [[418, 183], [473, 233], [697, 26], [725, 5, 740, 12], [720, -48],
      [692, -54, 666, -37], [418, 183]],
  ]],
  U: [696, [
    [[66, 690], [169, 690], [169, 252], [169, 77, 348, 77], [527, 77, 527, 252],
      [527, 690], [630, 690], [630, 254], [630, -11, 348, -11], [66, -11, 66, 254], [66, 690]],
  ]],
  A: [661, [
    [[25, 0], [282, 690], [379, 690], [637, 0], [527, 0], [463, 172], [194, 172], [130, 0], [25, 0]],
    [[226, 253], [432, 253], [330, 541], [226, 253]],
  ]],
  B: [640, [
    [[75, 0], [75, 690], [335, 690], [554, 690, 554, 518], [554, 412, 470, 367],
      [600, 327, 600, 190], [600, 0, 371, 0], [75, 0]],
    [[178, 404], [329, 404], [451, 404, 451, 508], [451, 607, 331, 607], [178, 607], [178, 404]],
    [[178, 84], [363, 84], [496, 84, 496, 198], [496, 319, 363, 319], [178, 319], [178, 84]],
  ]],
  L: [526, [
    [[75, 690], [178, 690], [178, 89], [503, 89], [503, 0], [75, 0], [75, 690]],
  ]],
};

const spacing = [["Q", "U", -40], ["U", "A", -31], ["A", "B", -13], ["B", "L", -16], ["L", "A", -46]];
const date = Date.UTC(2026, 11, 15);
const onCurve = ([x, y]) => ({ x, y, onCurve: true });

function outline(segments) {
  const [[x, y], ...rest] = segments;
  const contour = [onCurve([x, y])];
  for (const segment of rest) {
    if (segment.length === 4) {
      contour.push({ x: segment[0], y: segment[1], onCurve: false });
    }
    contour.push(onCurve(segment.slice(-2)));
  }
  const end = contour.at(-1);
  if (end.x === x && end.y === y) contour.pop();
  return contour;
}

await runCli(async () => {
  const font = new editor.Font();
  const data = font.get();
  Object.assign(data.head, { unitsPerEm: 1000, created: date, modified: date });
  Object.assign(data.hhea, { ascent: 815, descent: -185, lineGap: 0 });
  Object.assign(data["OS/2"], {
    usWeightClass: 600, usWidthClass: 5, fsType: 0,
    sTypoAscender: 815, sTypoDescender: -185, sTypoLineGap: 0, usWinAscent: 815, usWinDescent: 185,
    sCapHeight: 690, sxHeight: 500, achVendID: "QABL",
  });
  Object.assign(data.name, {
    fontFamily: "Quabla Wordmark", fontSubFamily: "SemiBold", uniqueSubFamily: "Quabla Wordmark 2.0",
    fullName: "Quabla Wordmark SemiBold", postScriptName: "QuablaWordmark-SemiBold", version: "Version 2.0",
    copyright: "Copyright 2026 QUABLA. Original wordmark outlines.",
  });
  data.glyf = [
    { name: ".notdef", unicode: [], contours: [], advanceWidth: 500, leftSideBearing: 0 },
    { name: "space", unicode: [32], contours: [], advanceWidth: 300, leftSideBearing: 0 },
    ...Object.entries(letters).map(([name, [advanceWidth, segments]]) => {
      const contours = segments.map(outline);
      const leftSideBearing = Math.min(...contours.flat().map(point => point.x));
      return { name, unicode: [name.codePointAt(0)], contours, advanceWidth, leftSideBearing };
    }),
  ];
  data.GPOS = pairKerning(data.glyf, spacing);
  const bytes = await compress(font.write({ type: "ttf", toBuffer: true, kerning: true }));
  await writeAtomic(join(root, "assets", "fonts", "quabla-wordmark.woff2"), bytes);
  console.log("Built Quabla Wordmark (" + bytes.length + " bytes).");
});
