"""Build Quabla Display and Quabla Interface.

Install fonttools[woff] and skia-pathops. Get Onest[wght].ttf and OFL.txt from
https://github.com/google/fonts/tree/4c1db3aec83c67dd223dd82a68c039cab30917a9/ofl/onest
and save them together as Onest.ttf and Onest-OFL.txt. Then run
python scripts/build-brand-fonts.py <source-directory>.
"""

import argparse
import hashlib
from math import hypot
from pathlib import Path

from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont


FONT_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"
# Google Fonts repository revision 4c1db3aec83c67dd223dd82a68c039cab30917a9.
ONEST_HASH = "966c5c29b4755da84b6854d5c21dd4eaa2420225d0e9874de602de176d4a9f31"
ONEST_LICENSE_HASH = "071195d8806e226faeee60259c28ca67b458227af5195a73f5cfcab06e3003bc"

# Coordinates use a baseline of 0 and a cap height of 690 on a 1000-unit em.
ADVANCES = {
    "A": 684, "B": 641, "C": 656, "D": 681, "E": 562, "F": 548, "G": 693,
    "H": 674, "I": 252, "J": 499, "K": 644, "L": 533, "M": 802, "N": 690,
    "O": 716, "P": 621, "Q": 724, "R": 658, "S": 614, "T": 587, "U": 675,
    "V": 657, "W": 891, "X": 655, "Y": 614, "Z": 601, "-": 374,
    "a": 545, "b": 599, "l": 272, "u": 579,
}


def contour(pen, points, *, hole=False):
    outline = RecordingPen()
    outline.moveTo(points[0])
    for point in points[1:]:
        if len(point) == 2:
            outline.lineTo(point)
        else:
            outline.qCurveTo(point[:2], point[2:])
    outline.closePath()
    area = AreaPen()
    outline.replay(area)
    reverse = (area.value < 0) == hole
    outline.replay(ReverseContourPen(pen) if reverse else pen)


def rounded_box(pen, left, bottom, right, top, x, y, *, hole=False):
    contour(pen, [
        (left, bottom + y), (left, top - y), (left, top, left + x, top),
        (right - x, top), (right, top, right, top - y), (right, bottom + y),
        (right, bottom, right - x, bottom), (left + x, bottom),
        (left, bottom, left, bottom + y),
    ], hole=hole)


def bar(pen, x1, y1, x2, y2):
    contour(pen, [(x1, y1), (x1, y2), (x2, y2), (x2, y1)])


def stroke(pen, start, end, width=94):
    dx, dy = end[0] - start[0], end[1] - start[1]
    scale = width / (2 * hypot(dx, dy))
    x, y = -dy * scale, dx * scale
    contour(pen, [
        (round(start[0] + x), round(start[1] + y)),
        (round(end[0] + x), round(end[1] + y)),
        (round(end[0] - x), round(end[1] - y)),
        (round(start[0] - x), round(start[1] - y)),
    ])


def open_bowl(pen):
    contour(pen, [
        (603, 587), (565, 649, 482, 681), (437, 701, 338, 701),
        (54, 701, 54, 418), (54, 269), (54, -11, 338, -11),
        (501, -11, 608, 113), (536, 178), (462, 80, 341, 80),
        (153, 80, 153, 273), (153, 415), (153, 610, 341, 610),
        (458, 610, 532, 520),
    ])


def draw_display(letter, pen):
    if letter == "A":
        contour(pen, [(27, 0), (293, 690), (391, 690), (657, 0), (555, 0),
                      (490, 177), (192, 177), (129, 0)])
        contour(pen, [(223, 260), (341, 583), (459, 260)], hole=True)
    elif letter == "B":
        contour(pen, [
            (56, 0), (56, 690), (347, 690), (549, 690, 549, 525),
            (549, 412, 463, 370), (585, 332, 585, 200),
            (585, 0, 364, 0),
        ])
        rounded_box(pen, 151, 408, 455, 606, 81, 68, hole=True)
        rounded_box(pen, 151, 84, 488, 325, 88, 82, hole=True)
    elif letter in "CG":
        open_bowl(pen)
        if letter == "G":
            bar(pen, 358, 272, 627, 359)
            bar(pen, 535, 117, 627, 359)
    elif letter == "D":
        contour(pen, [(56, 0), (56, 690), (326, 690), (626, 690, 626, 394),
                      (626, 296), (626, 0, 326, 0)])
        contour(pen, [(151, 88), (322, 88), (529, 88, 529, 296), (529, 394),
                      (529, 602, 322, 602), (151, 602)], hole=True)
    elif letter in "EF":
        bar(pen, 56, 0, 151, 690)
        bar(pen, 151, 601, 513, 690)
        bar(pen, 151, 309, 462, 396)
        if letter == "E":
            bar(pen, 151, 0, 516, 89)
    elif letter == "H":
        bar(pen, 56, 0, 151, 690)
        bar(pen, 523, 0, 618, 690)
        bar(pen, 151, 309, 523, 399)
    elif letter == "I":
        bar(pen, 78, 0, 174, 690)
    elif letter == "J":
        contour(pen, [(45, 184), (140, 184), (140, 78, 230, 78),
                      (354, 78, 354, 209), (354, 690), (450, 690), (450, 204),
                      (450, -11, 229, -11), (45, -11, 45, 184)])
    elif letter == "K":
        bar(pen, 56, 0, 151, 690)
        stroke(pen, (142, 297), (527, 658))
        stroke(pen, (285, 412), (571, 30))
    elif letter == "L":
        contour(pen, [(57, 0), (57, 690), (153, 690), (153, 90),
                      (481, 90), (493, 78), (493, 0)])
    elif letter in "MN":
        width = ADVANCES[letter]
        bar(pen, 56, 0, 151, 690)
        bar(pen, width - 151, 0, width - 56, 690)
        if letter == "M":
            stroke(pen, (107, 655), (401, 262))
            stroke(pen, (401, 262), (695, 655))
        else:
            stroke(pen, (103, 660), (587, 30))
    elif letter == "O":
        rounded_box(pen, 52, -10, 664, 700, 238, 236)
        rounded_box(pen, 150, 82, 566, 608, 155, 158, hole=True)
    elif letter == "Q":
        contour(pen, [(376, -12), (47, -12, 47, 345), (47, 702, 376, 702),
                      (705, 702, 705, 345), (705, -12, 376, -12)])
        contour(pen, [(376, 91), (587, 91, 587, 345), (587, 599, 376, 599),
                      (165, 599, 165, 345), (165, 91, 376, 91)], hole=True)
        contour(pen, [(406, 198), (480, 269), (723, 25), (650, -48)])
    elif letter == "u":
        contour(pen, [(62, 512), (173, 512), (173, 205), (173, 89, 278, 89),
                      (406, 89, 406, 230), (406, 512), (517, 512), (517, 0),
                      (411, 0), (411, 75), (357, -12, 244, -12), (62, -12, 62, 186)])
    elif letter == "a":
        contour(pen, [(62, 433), (144, 525, 291, 525), (492, 525, 492, 351),
                      (492, 0), (388, 0), (388, 64), (339, -12, 225, -12),
                      (48, -12, 48, 146), (48, 307, 248, 307), (383, 307),
                      (383, 343), (383, 434, 285, 434), (190, 434, 133, 373)])
        contour(pen, [(160, 150), (160, 75, 251, 75), (383, 75, 383, 208),
                      (383, 228), (252, 228), (160, 228, 160, 150)], hole=True)
    elif letter == "b":
        contour(pen, [(62, 0), (62, 710), (173, 710), (173, 440),
                      (230, 525, 343, 525), (555, 525, 555, 256), (555, -12, 343, -12),
                      (229, -12, 168, 76), (168, 0)])
        contour(pen, [(172, 256), (172, 89, 306, 89), (441, 89, 441, 256),
                      (441, 424, 306, 424), (172, 424, 172, 256)], hole=True)
    elif letter == "l":
        contour(pen, [(67, 710), (178, 710), (178, 142), (178, 95, 222, 95),
                      (236, 95), (236, 0), (206, 0), (67, 0, 67, 138)])
    elif letter in "PR":
        contour(pen, [(56, 0), (56, 690), (326, 690), (574, 690, 574, 475),
                      (574, 260, 326, 260), (152, 260), (152, 0)])
        rounded_box(pen, 152, 346, 476, 604, 100, 85, hole=True)
        if letter == "R":
            stroke(pen, (329, 287), (589, 35))
    elif letter == "S":
        contour(pen, [
            (46, 127), (111, 192), (195, 76, 323, 76), (459, 76, 459, 177),
            (459, 253, 349, 287), (232, 323), (71, 374, 71, 506),
            (71, 701, 317, 701), (466, 701, 555, 592), (491, 527),
            (415, 614, 313, 614), (169, 614, 169, 511), (169, 434, 271, 402),
            (388, 366), (556, 314, 556, 180), (556, -11, 322, -11),
            (155, -11, 46, 127),
        ])
    elif letter == "T":
        bar(pen, 31, 601, 556, 690)
        bar(pen, 246, 0, 341, 601)
    elif letter == "U":
        contour(pen, [
            (54, 690), (150, 690), (150, 248), (150, 81, 337, 81),
            (525, 81, 525, 248), (525, 690), (621, 690), (621, 246),
            (621, -11, 337, -11), (54, -11, 54, 246),
        ])
    elif letter == "V":
        contour(pen, [(28, 690), (135, 690), (328, 124), (522, 690),
                      (629, 690), (378, 0), (279, 0)])
    elif letter == "W":
        contour(pen, [(26, 690), (130, 690), (240, 139), (396, 604), (491, 604),
                      (648, 139), (761, 690), (865, 690), (706, 0), (608, 0),
                      (444, 482), (281, 0), (183, 0)])
    elif letter == "X":
        stroke(pen, (82, 659), (572, 31), 98)
        stroke(pen, (572, 659), (82, 31), 98)
    elif letter == "Y":
        stroke(pen, (72, 660), (307, 340))
        stroke(pen, (542, 660), (307, 340))
        bar(pen, 260, 0, 354, 357)
    elif letter == "Z":
        bar(pen, 45, 602, 552, 690)
        stroke(pen, (506, 632), (94, 54))
        bar(pen, 45, 0, 554, 88)
    elif letter == "-":
        bar(pen, 43, 291, 331, 379)


def write_display(path):
    glyph_order = [".notdef", "space", *ADVANCES]
    glyphs = {}
    metrics = {}
    for letter in glyph_order:
        pen = TTGlyphPen(None)
        if letter == ".notdef":
            rounded_box(pen, 65, 0, 535, 690, 40, 40)
            rounded_box(pen, 137, 72, 463, 618, 20, 20, hole=True)
        elif letter != "space":
            draw_display(letter, pen)
        glyph = pen.glyph()
        glyph.recalcBounds(None)
        glyphs[letter] = glyph
        metrics[letter] = (ADVANCES.get(letter, 320 if letter == "space" else 600), getattr(glyph, "xMin", 0))

    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(glyph_order)
    builder.setupCharacterMap({32: "space", **{ord(letter): letter for letter in ADVANCES}})
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=785, descent=-170)
    builder.setupNameTable({
        "familyName": "Quabla Display",
        "styleName": "Regular",
        "uniqueFontIdentifier": "QUABLA Quabla Display 1.1",
        "fullName": "Quabla Display",
        "psName": "QuablaDisplay-Regular",
        "version": "Version 1.100",
        "copyright": "Copyright 2026 QUABLA. Original display outlines.",
    })
    builder.setupOS2(sTypoAscender=785, sTypoDescender=-170, usWinAscent=805,
                      usWinDescent=180, usWeightClass=400, sCapHeight=690)
    builder.setupPost()
    font = builder.font
    removeOverlaps(font)
    addOpenTypeFeaturesFromString(font, """feature kern {
        pos Q u -11;
        pos u a -14;
        pos a b -12;
        pos b l -17;
        pos l a -14;
        pos Q U -10;
        pos U A -12;
        pos A B -11;
        pos B L -8;
        pos L A -8;
        pos A V -45;
        pos V A -45;
        pos T A -46;
        pos W A -36;
        pos Y O -34;
    } kern;""")
    font["head"].created = font["head"].modified = 3850070400
    font.recalcTimestamp = False
    font.flavor = "woff2"
    font.save(path)


def write_interface(source, path):
    font = TTFont(source, recalcTimestamp=False)
    instantiateVariableFont(font, {"wght": (350, 450, 850)}, inplace=True)
    # Scientific readouts keep their width as a digit changes. The proportional alternate remains.
    digits = ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine")
    for table in font["cmap"].tables:
        if table.isUnicode():
            for codepoint, digit in enumerate(digits, start=ord("0")):
                if codepoint in table.cmap:
                    table.cmap[codepoint] = f"{digit}.tf"
    advance, bearing = font["hmtx"].metrics["space"]
    font["hmtx"].metrics["space"] = (advance - 12, bearing)

    names = {
        1: "Quabla Interface", 3: "QUABLA Quabla Interface 1.0",
        4: "Quabla Interface", 6: "QuablaInterface-Regular",
        16: "Quabla Interface", 21: "Quabla Interface", 25: "QuablaInterface",
    }
    for name in font["name"].names:
        if name.nameID in names:
            name.string = names[name.nameID]
        elif name.nameID == 0:
            name.string = name.toUnicode() + "\nCopyright 2026 QUABLA for interface adaptations."

    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    ranges = [(0x20, 0x024F), (0x0300, 0x052F), (0x1C80, 0x1C8A), (0x1E00, 0x1EFF),
              (0x2000, 0x206F), (0x20A0, 0x218F), (0x2190, 0x22FF)]
    selection = subset.Subsetter(options=options)
    selection.populate(unicodes={code for lo, hi in ranges for code in range(lo, hi + 1)})
    selection.subset(font)
    font.flavor = "woff2"
    font.save(path)


def verify_sha256(file, expected):
    if hashlib.sha256(file.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Expected the pinned Onest source for {file.name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Directory containing Onest.ttf and Onest-OFL.txt")
    args = parser.parse_args()
    original, license_file = args.source / "Onest.ttf", args.source / "Onest-OFL.txt"
    verify_sha256(original, ONEST_HASH)
    verify_sha256(license_file, ONEST_LICENSE_HASH)
    write_display(FONT_DIR / "quabla-display.woff2")
    write_interface(original, FONT_DIR / "quabla-interface.woff2")
    upstream_license = license_file.read_text(encoding="utf-8")
    copyright_line, remaining_license = upstream_license.split("\n", 1)
    derivative_license = "\n".join((
        copyright_line,
        "Copyright 2026 QUABLA for interface adaptations.",
        remaining_license,
    ))
    (FONT_DIR / "quabla-interface-OFL.txt").write_text(derivative_license, encoding="utf-8", newline="\n")
