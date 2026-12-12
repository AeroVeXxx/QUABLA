"""Build QUABLA's local static problem bank from its olympiad workbook."""

import argparse
import hashlib
import json
import posixpath
import re
import shutil
import tempfile
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

from lxml import etree

from problem_taxonomy import classify


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_BOOK = ROOT / "outputs" / "olympiad-bank" / "Олимпиадные задачи.xlsx"
DEFAULT_DESTINATION = ROOT / "content" / "problem-bank"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
CELL = re.compile(r"([A-Z]+)(\d+)")
WORKSHEET = re.compile(r"^#?'([^']+)'!\$?[A-Z]+\$?(\d+)$")
URL = re.compile(r"^https?://", flags=re.I)
MARKER = re.compile(r"\[([^\]\n]*?(?:рисунок|рисунки|figure)[^\]\n]*?)\]", re.I)
SHARD_SIZE = 64


def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def write_summary(destination, rows):
    open_catalog = ROOT / "content" / "problem-open" / "catalog.json"
    open_rows = json.loads(open_catalog.read_text(encoding="utf-8"))["rows"] if open_catalog.is_file() else []
    local_ids = {row[0] for row in rows}
    totals = Counter(row[14] for row in rows)
    totals.update(row[14] for row in open_rows if row[0] not in local_ids)
    dump(destination / "summary.json", {
        "version": 1, "openCount": len(open_rows),
        "mathematics": totals["mathematics"], "physics": totals["physics"],
    })


def xml(book, path):
    return etree.fromstring(book.read(path))


def relationships(book, path):
    return {item.get("Id"): item.get("Target") for item in xml(book, path)}


def shared_strings(book):
    return ["".join(item.itertext()) for item in xml(book, "xl/sharedStrings.xml")]


def cells(book, sheet, strings, links=None):
    path = f"xl/worksheets/sheet{sheet}.xml"
    relpath = f"xl/worksheets/_rels/sheet{sheet}.xml.rels"
    targets = relationships(book, relpath) if links is not None and relpath in book.namelist() else {}
    tags = ("{*}row", "{*}hyperlink") if links is not None else ("{*}row",)
    with book.open(path) as source:
        for _, element in etree.iterparse(source, events=("end",), tag=tags):
            if element.tag.endswith("}row"):
                row = {}
                for cell in element:
                    col, _ = CELL.fullmatch(cell.get("r")).groups()
                    kind = cell.get("t")
                    value = cell.findtext("{*}v") or ""
                    if kind == "s":
                        value = strings[int(value)]
                    elif kind == "inlineStr":
                        value = "".join(cell.find("{*}is").itertext())
                    if value:
                        row[col] = value
                    if links is not None:
                        formula = cell.findtext("{*}f") or ""
                        match = re.match(r'(?i)(?:_xlfn\.)?HYPERLINK\("((?:[^"]|"")*)"', formula)
                        if match:
                            links[cell.get("r")] = match[1].replace('""', '"')
                yield int(element.get("r")), row
            else:
                location = element.get("location")
                target = targets.get(element.get(REL + "id"))
                if location or target:
                    links[element.get("ref")] = target or location
            element.clear()
            while element.getprevious() is not None:
                del element.getparent()[0]


def outside(value):
    return value if value and URL.match(value) else ""


def location(value):
    match = WORKSHEET.fullmatch(value)
    return (match[1], int(match[2])) if match else ("", 0)


def read_texts(book, strings):
    texts, references, links = {}, {}, {}
    section = {}
    for row, values in cells(book, 6, strings, links):
        if row < 7 or not values.get("B"):
            continue
        code, part = values["B"], values.get("C")
        if part == "Условие":
            references[row] = code
            texts[code] = {"q": [], "s": [], "a": [], "h": [], "lang": values.get("H", ""),
                           "license": values.get("G", ""), "row": row}
        if code not in texts:
            continue
        update = {"Условие": "q", "Решение": "s", "Ответ": "a", "Подсказка": "h"}.get(part)
        if update:
            section[code] = update
        if code in section and values.get("D"):
            texts[code][section[code]].append(values["D"])
    for item in texts.values():
        row = item.pop("row")
        item["source"] = outside(links.get(f"I{row}"))
        item["figSource"] = outside(links.get(f"E{row}"))
        for part in ("q", "s", "a", "h"):
            item[part] = "\n".join(item[part])
    return texts, references


def drawings(book, sheet):
    name = f"drawing{sheet}.xml"
    targets = relationships(book, f"xl/drawings/_rels/{name}.rels")
    for anchor in xml(book, f"xl/drawings/{name}"):
        origin = anchor.find("{*}from")
        picture = anchor.find("{*}pic")
        if origin is None or picture is None:
            continue
        image = picture.find(".//{*}blip")
        local = targets.get(image.get(REL + "embed"))
        if local:
            path = local.lstrip("/") if local.startswith("/") else posixpath.normpath(posixpath.join("xl/drawings", local))
            if not path.startswith("xl/media/"):
                raise ValueError(f"Unexpected image path: {path}")
            yield int(origin.findtext("{*}row")) + 1, int(origin.findtext("{*}col")), path


def gallery(book, strings):
    labels = {}
    code = ""
    for row, val in cells(book, 7, strings):
        if "  /  " in val.get("B", "") and val.get("D") == "К задаче":
            code = val["B"].split("  /  ", 1)[0]
        for letter, col in (("B", 1), ("D", 3)):
            label = re.fullmatch(r"Рисунок (\d+)", val.get(letter, ""))
            if code and label:
                labels[row + 1, col] = (code, int(label[1]))
    images = defaultdict(list)
    for row, col, path in drawings(book, 2):
        if (row, col) in labels:
            code, number = labels[row, col]
            images[code].append((number, path, False))
    return images


def page_range(value):
    numbers = [int(number) for number in re.findall(r"\d+", value)]
    return range(numbers[0], numbers[-1] + 1) if numbers else ()


def attachments(book, strings):
    pages = {}
    labels = dict(cells(book, 5, strings))
    for row, _, asset in drawings(book, 1):
        label = labels.get(row - 1, {}).get("B", "")
        file, _, page = label.rpartition("  /  ")
        if file and (numbers := page_range(page)):
            pages[file, numbers[0]] = asset
    for row, val in cells(book, 2, strings):
        if row < 7 or not val.get("F"):
            continue
        file = val.get("I", "")
        statement = [(num, pages[file, num], True) for num in page_range(val.get("G", ""))
                     if (file, num) in pages]
        solution = [(num, pages[file, num], True) for num in page_range(val.get("H", ""))
                    if (file, num) in pages]
        shared = [(num, path, page) for num, path, page in statement
                  if any(path == other_path for _, other_path, _ in solution)]
        regular = [figure for figure in statement if figure not in shared]
        yield row, ({"q": val["F"], "lang": "uk", "file": file}, regular, solution, shared)


def collect_figure_numbers(text):
    return {int(number) for match in MARKER.finditer(text)
            for number in re.findall(r"(?:рисун(?:ок|ки)|figure)\s+(\d+)", match[1], re.I)}


def split_figures(images, info):
    in_question = collect_figure_numbers(info["q"])
    in_solution = collect_figure_numbers(info["s"] + "\n" + info["a"])
    question, solution = [], []
    for figure in sorted(images):
        if figure[0] in in_solution:
            solution.append(figure)
        if figure[0] in in_question or figure[0] not in in_solution:
            question.append(figure)
    return question, solution


def salt(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:18]


def build(book, dest):
    strings = shared_strings(book)
    content, references = read_texts(book, strings)
    figures = gallery(book, strings)
    attached = dict(attachments(book, strings))
    print(f"Read {len(content):,} statements, {sum(map(len, figures.values())):,} diagram placements.", flush=True)

    links = {}
    rows = list(cells(book, 1, strings, links))
    assets = dest / "images"
    assets.mkdir()
    asset_names = {}
    known_ids = set()
    counts = Counter()
    vocabularies = {key: {} for key in ("contests", "countries", "rounds", "topics", "languages")}

    def vocabulary(key, value):
        table = vocabularies[key]
        return table.setdefault(value, len(table))

    def asset(image):
        number, source, page = image
        if source not in asset_names:
            data = book.read(source)
            digest = hashlib.sha256(data).hexdigest()[:24]
            name = digest + Path(source).suffix.lower()
            target = assets / name[:2] / name
            if not target.exists():
                target.parent.mkdir(exist_ok=True)
                target.write_bytes(data)
            asset_names[source] = f"{name[:2]}/{name}"
        return [number, asset_names[source], int(page)]

    catalog = []
    problems, solutions = {}, {}
    for row, values in rows:
        if row < 7 or values.get("B") not in {"1", "2", "3", "4", "5"} or not values.get("C"):
            continue
        link = links.get(f"L{row}", "")
        original_solution = outside(links.get(f"M{row}"))
        sheet, target = location(link)
        info = {}
        question_images, solution_images, shared_images = [], [], []
        if sheet == "Тексты задач":
            code = references[target]
            info = content[code]
            question_images, solution_images = split_figures(figures.get(code, []), info)
            identity = "workbook/" + code
        elif sheet == "Из вложений":
            info, question_images, solution_images, shared_images = attached[target]
            identity = f"attachment/{info['file']}/{values.get('I')}/{values.get('J')}"
        else:
            identity = f"link/{link}/{values.get('E')}/{values.get('I')}/{values.get('J')}"
        problem_id = salt(identity)
        if problem_id in known_ids:
            problem_id = salt(f"{identity}/{row}")
        known_ids.add(problem_id)
        subject = "physics" if values["C"] == "Физика" else "mathematics"
        tags = values.get("D", "")
        title = values.get("K", "")
        topic, sub = classify(subject, tags, title, info.get("q", ""))
        flags = (
            int(bool(info.get("q")))
            | (2 if info.get("s") or solution_images else 0)
            | (4 if question_images or solution_images or shared_images else 0)
            | (8 if original_solution else 0)
            | (16 if info.get("a") else 0)
        )
        year = values.get("G", "")
        catalog.append([
            problem_id, int(values["B"]), topic, sub, vocabulary("contests", values.get("E", "")),
            vocabulary("countries", values.get("F", "")), int(year) if year.isdigit() else None,
            values.get("H", ""), vocabulary("rounds", values.get("I", "")),
            values.get("J", ""), title, flags, vocabulary("languages", info.get("lang", "")),
            vocabulary("topics", tags), subject,
        ])
        problem = {
            "text": info.get("q"), "hint": info.get("h"), "source": info.get("source") or outside(link),
            "solutionSource": original_solution, "figureSource": info.get("figSource"),
            "sourceName": values.get("N"), "license": info.get("license"), "file": info.get("file"),
            "figures": [asset(image) for image in question_images],
            "sharedPages": [asset(image) for image in shared_images],
        }
        problems[problem_id] = {k: v for k, v in problem.items() if v}
        solution = {"text": info.get("s"), "answer": info.get("a"),
                    "figures": [asset(image) for image in solution_images]}
        if solution := {k: v for k, v in solution.items() if v}:
            solutions[problem_id] = solution
        counts[subject] += 1
        counts["statements"] += bool(flags & 1)
        counts["solutions"] += bool(flags & (2 | 8 | 16))
        counts["withFigures"] += bool(flags & 4)
        counts["unknownYear"] += not year.isdigit()
        counts["figurePlacements"] += len(question_images) + len(solution_images)

    count = len(catalog)
    if count != len(known_ids) or not count or len(content) + len(attached) != counts["statements"]:
        raise ValueError("Problem index is inconsistent with the workbook's text worksheets.")
    for index in range(0, count, SHARD_SIZE):
        ids = [row[0] for row in catalog[index:index + SHARD_SIZE]]
        number = index // SHARD_SIZE
        dump(dest / f"p{number}.json", {key: problems[key] for key in ids})
        available = {key: solutions[key] for key in ids if key in solutions}
        if available:
            dump(dest / f"s{number}.json", available)
    counts["images"] = len({path for path in asset_names.values()})
    dump(dest / "catalog.json", {
        "version": 1, "size": SHARD_SIZE, "counts": counts, "rows": catalog,
        **{key: list(table) for key, table in vocabularies.items()},
    })
    write_summary(dest, catalog)
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path, default=DEFAULT_BOOK, nargs="?")
    parser.add_argument("--output", type=Path, default=DEFAULT_DESTINATION)
    args = parser.parse_args()
    destination = args.output.resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    # Stage beside the destination so that an unsuccessful import leaves the previous build usable.
    with ZipFile(args.workbook) as book, tempfile.TemporaryDirectory(
        prefix=".problem-bank-", dir=destination.parent
    ) as temp:
        stage = Path(temp) / "build"
        stage.mkdir()
        counts = build(book, stage)
        previous = Path(temp) / "previous"
        if destination.exists():
            if not (destination / "catalog.json").is_file():
                raise ValueError(f"Refusing to replace a directory without a problem catalog: {destination}")
            destination.rename(previous)
        try:
            stage.rename(destination)
        except OSError:
            if previous.exists():
                previous.rename(destination)
            raise
        if previous.exists():
            shutil.rmtree(previous)
    print(json.dumps(counts, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
