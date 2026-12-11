"""Build the 1,000-problem QUABLA collection from redistributable sources."""

import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path

import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parents[1]
COLLECTION_SIZE = 1000
NZ_URL = "https://www.mathsolympiad.org.nz/competitions/nzmo/files/problems.php"
FY_URL = "https://fyziklani.org/download/{year}/solutions.pdf"
BENCH_URL = "https://huggingface.co/datasets/nvidia/Nemotron-IMO-Bench"
LICENSE_BY = "https://creativecommons.org/licenses/by/4.0/"
LICENSE_SA = "https://creativecommons.org/licenses/by-sa/3.0/"
NUMBERED = re.compile(r"(?ms)^[ \t]*(\d{1,2})\.[ \t]+(.*?)(?=^[ \t]*\d{1,2}\.[ \t]+|\Z)")
ARCHIVE_IMAGE = re.compile(r"[0-9a-f]{2}/[0-9a-f]{24}\.(?:png|jpe?g)", re.I)

# Each of these organizer booklets includes the CC BY-SA 3.0 notice.
FYKOS_PAPERS = {
    "Fyziklani": {
        *(f"https://fyziklani.org/download/{year}/reseni.pdf" for year in range(2011, 2018)),
        *(FY_URL.format(year=year) for year in range(2018, 2027)),
    },
    "Physics Brawl Online": {
        f"https://physicsbrawl.org/download/{year}/solutions.pdf" for year in range(2012, 2026)
    },
}

# Reviewed problems with plain-text statements or an explicitly checked formula transcription.
# Values preserve the topic independently of the English PDF's wording.
NZ_SELECTION = {
    (2021, 1): {1: "counting", 6: "invariants", 8: "graphs"},
    (2021, 2): {3: "primes"},
    (2022, 1): {2: "invariants", 4: "invariants", 5: "counting", 6: "divisibility", 7: "triangles"},
    (2023, 1): {1: "graphs"},
    (2024, 1): {1: "equations", 3: "coordinates", 4: "counting", 5: "equations", 7: "counting"},
    (2024, 2): {1: "invariants", 4: "divisibility"},
    (2025, 1): {1: "divisibility", 4: "counting", 7: "triangles"},
    (2025, 2): {1: "coordinates"},
    (2026, 1): {2: "circles", 4: "graphs", 6: "triangles", 7: "counting"},
}
NZ_TAXONOMY = {
    "counting": ("discrete", "Counting"), "invariants": ("discrete", "Invariants and parity"),
    "graphs": ("discrete", "Graph theory"), "primes": ("number", "Prime numbers"),
    "divisibility": ("number", "Divisibility"), "triangles": ("geometry", "Triangles"),
    "circles": ("geometry", "Circles"), "coordinates": ("geometry", "Plane geometry"),
    "equations": ("algebra", "Equations"),
}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def clean_statement(text):
    text = re.sub(r"(?m)^[ \t]*(?:www\.)?mathsolympiad\.org\.nz[ \t]*$", "", text)
    text = re.sub(r"(?m)^[ \t]*\d+[ \t]*$", "", text).strip()
    text = re.sub(r"\u00ad[ \t]*\r?\n[ \t]*|\ufffe[ \t]*\r?\n[ \t]*", "", text)
    text = text.replace("sheet\ufffethick", "sheet-thick").replace("sheets\ufffethick", "sheets-thick")
    text = text.replace("\ufffe", "").replace("∠AF D", "∠AFD").replace("XY .", "XY.")
    text = re.sub(r"\$(?=\d)", lambda _: r"\$", text)
    text = re.sub(r"\r?\n[ \t]*(?=•|\([a-z]\)|For example,)", "\n\n", text)
    return "\n\n".join(" ".join(block.split()) for block in re.split(r"\n\s*\n", text) if block.strip())


def original_figure(output, paper, key, page, box):
    figure = output / "images" / key
    figure.parent.mkdir(parents=True, exist_ok=True)
    x, y, width, height = box
    subprocess.run([
        "pdftoppm", "-f", str(page), "-l", str(page), "-singlefile", "-r", "216",
        "-x", str(x), "-y", str(y), "-W", str(width), "-H", str(height), "-png",
        str(paper), str(figure),
    ], check=True)
    return [[1, f"open/images/{key}.png", 0]]


def new_zealand(papers, output):
    for (year, round_), selected in NZ_SELECTION.items():
        path = papers / f"nz-{year}-{round_}.pdf"
        problems = {}
        with pdfium.PdfDocument(path) as paper:
            for page in range(1, len(paper)):
                text = paper[page].get_textpage().get_text_range()
                for match in NUMBERED.finditer(text):
                    problems[int(match[1])] = (page + 1, clean_statement(match[2]))
        address = f"{NZ_URL}?round={round_}&year={year}"
        for number, subtopic in selected.items():
            page, statement = problems[number]
            topic, raw_topic = NZ_TAXONOMY[subtopic]
            level = 4 if round_ == 2 or number >= 6 else 2 if number <= 2 else 3
            key = f"nzmo-{year}-r{round_}-{number}"
            data = {
                "text": statement, "source": f"{address}#page={page}",
                "sourceName": "New Zealand Mathematical Olympiad Committee (NZMOC)",
                "license": "CC BY 4.0", "licenseLink": LICENSE_BY,
                "solutionSource": f"{NZ_URL}?round={round_}&type=solutions&year={year}",
            }
            if (year, round_, number) == (2026, 1, 7):
                # Crop only the margins around the original figure on page 3 of the 2026 paper.
                # The rectangle was measured in the 108 dpi reference and rendered at 216 dpi.
                data["figures"] = original_figure(output, path, key, page, (644, 700, 594, 408))
                # The PDF text layer serializes figure labels in page order. Use the checked statement
                # rather than retaining those labels as standalone lines in the text.
                data["text"] = (
                    "An $a \\times b$ square grid has $ab$ vertices (points at the corners of the squares) and "
                    "$2ab-a-b$ edges joining the vertices. We draw $n$ straight lines crossing some edges of "
                    "the grid. The lines could be parallel to the sides of the grid, or at an angle. If a line "
                    "only touches an edge at a vertex, it does not count as “crossing” that edge. Find, in "
                    "terms of $a$ and $b$, the minimum value of $n$ such that it is possible to draw the lines "
                    "in such a way that each edge in the grid is crossed at least once.\n\n"
                    "For example, the below is an example of a line through a $4 \\times 3$ grid, along with "
                    "the edges it “crosses”.\n\n[Figure 1]"
                )
                level = 5
            elif (year, round_, number) == (2024, 1, 4):
                data["figures"] = original_figure(output, path, key, page, (810, 1616, 250, 114))
                data["text"] = statement.replace(
                    "A positive integer n is called", "\n\n[Figure 1]\n\nA positive integer n is called", 1
                )
            if not statement or len(statement) < 45 or "\ufffd" in statement:
                raise ValueError(f"Could not extract a complete statement for {key}")
            row = [key, level, topic, subtopic, "New Zealand Mathematical Olympiad", "Новая Зеландия",
                   year, "", f"Round {round_}", str(number), "", 1 | 8 | (4 if data.get("figures") else 0),
                   "en", raw_topic, "mathematics"]
            yield row, data, {}


def fykos_record(year, number, title, topic, subtopic, page, text):
    key = f"fyziklani-{year}-{number.lower()}"
    source = FY_URL.format(year=year) + f"#page={page}"
    return (
        [key, 2, topic, subtopic, "Fyziklani", "Чехия", int(year), "", "Командный тур", number, title, 9,
         "en", "Hydrostatics" if subtopic == "hydrostatics" else "Heat transfer", "physics"],
        {"text": text, "source": source, "sourceName": "FYKOS", "license": "CC BY-SA 3.0", "licenseLink": LICENSE_SA,
         "solutionSource": source},
        {},
    )


def new_fykos():
    yield fykos_record(
        "2026", "AA", "summer drink", "fluids", "hydrostatics", 3,
        "Consider a cylindrical glass with an internal radius of $R = 3.0\\,\\mathrm{cm}$ and an ice cube with "
        "a side length of $a = 2.5\\,\\mathrm{cm}$ floating on the surface. The height of the liquid level, "
        "including the floating ice, is $h = 10\\,\\mathrm{cm}$. By how many centimeters will the level change "
        "once the ice cube has completely melted? Provide a positive value if the level increases and a negative "
        "value if it decreases.\n\nVlado thought that he got lemonade with more ice than water. He was wrong.",
    )
    yield fykos_record(
        "2025", "AA", "quick pasta", "thermal", "heat", 3,
        "Honza is cooking pasta for dinner in his dorm room. He has at his disposal a cooker of power "
        "$P_1 = 1\\,200\\,\\mathrm{W}$ and a kettle of power $P_2 = 2\\,200\\,\\mathrm{W}$. What is the shortest "
        "time in which he is able to heat half a liter of water from $20\\,^{\\circ}\\mathrm{C}$ to "
        "$100\\,^{\\circ}\\mathrm{C}$?\n\nHonza was in a hurry to get dinner ready.",
    )


BENCH_TOPICS = {
    "algebra": ("algebra", (
        ("polynomials", r"\bpolynomials?\b"),
        ("inequalities", r"\b(?:inequalit\w+|positive real numbers)\b.*(?:\\(?:ge|le)[qslant]*\b|[<>])"),
        ("sequences", r"\b(?:sequences?|recurrence)\b"),
        ("equations", r"\b(?:equations?|functions?)\b"),
    )),
    "combinatorics": ("discrete", (
        ("graphs", r"\b(?:graphs?|vertices|edges|tournaments?)\b"),
        ("invariants", r"\b(?:invariants?|parity)\b"),
        ("counting", r"\b(?:number of ways|how many|count|permutations?)\b"),
    )),
    "geometry": ("geometry", (
        ("circles", r"\b(?:circles?|circumcircles?|incircles?|tangen\w+|concyclic)\b"),
        ("triangles", r"\b(?:triangles?|orthocenter|centroid|incenter|circumcenter)\b"),
        ("coordinates", r"\b(?:coordinates?|vectors?)\b"),
    )),
    "number theory": ("number", (
        ("primes", r"\bprimes?\b"),
        ("divisibility", r"\b(?:divisib\w*|multiples?|divisors?|modulo|congruen\w*)\b|\\(?:bmod|pmod)\b"),
    )),
}


def nemotron_math(papers):
    path = papers / "nemotron-imo-bench.jsonl"
    items = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line]
    if len(items) != 200 or len({item["id"] for item in items}) != 200:
        raise ValueError("Expected the 200 original Nemotron-IMO-Bench problems")
    for line, item in enumerate(items, start=1):
        number = item["id"]
        text = item["problem"]
        proof = item["proof"]
        if not text.strip() or not proof.strip():
            raise ValueError(f"Incomplete Nemotron-IMO-Bench problem: {number}")
        topic, choices = BENCH_TOPICS[item["subject"]]
        sub = next((key for key, pattern in choices if re.search(pattern, text, re.I | re.S)), "general")
        row = [f"nemotron-imo-{number.lower()}", 5, topic, sub, "Nemotron-IMO-Bench", "", 2026, "",
               "Тренировочная подборка · год публикации сборника", number, "", 3,
               "en", item["subject"].capitalize(), "mathematics"]
        data = {
            "text": text, "source": f"{BENCH_URL}/blob/main/data/test.jsonl#L{line}",
            "sourceName": "NVIDIA and Titu Andreescu", "license": "CC BY 4.0", "licenseLink": LICENSE_BY,
        }
        yield row, data, {"text": proof}


def archived_fykos(bank):
    catalog = json.loads((bank / "catalog.json").read_bytes())
    contests = catalog["contests"]
    for start in range(0, len(catalog["rows"]), catalog["size"]):
        candidates = [row for row in catalog["rows"][start:start + catalog["size"]]
                      if row[11] & 1 and contests[row[4]] in FYKOS_PAPERS]
        if not candidates:
            continue
        shard = start // catalog["size"]
        statements = json.loads((bank / f"p{shard}.json").read_bytes())
        file = bank / f"s{shard}.json"
        solutions = json.loads(file.read_bytes()) if file.exists() else {}
        for row in candidates:
            statement = statements[row[0]]
            source = statement.get("source", "").split("#", 1)[0]
            if source not in FYKOS_PAPERS[contests[row[4]]] or not statement.get("text"):
                continue
            row = list(row)
            for slot, field in [(4, "contests"), (5, "countries"), (8, "rounds"), (12, "languages"), (13, "topics")]:
                row[slot] = catalog[field][row[slot]]
            statement = dict(statement, sourceName="FYKOS", license="CC BY-SA 3.0", licenseLink=LICENSE_SA)
            solution = dict(solutions.get(row[0], {}))
            if not statement.get("solutionSource"):
                statement["solutionSource"] = statement["source"]
                row[11] |= 8
            yield row, statement, solution


def copy_archive_figures(item, bank, output):
    figures = []
    for number, path, page in item.get("figures", ()):
        if not ARCHIVE_IMAGE.fullmatch(path):
            raise ValueError(f"Unexpected archived image name: {path}")
        destination = output / "images" / path
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(bank / "images" / path, destination)
        figures.append([number, f"open/images/{path}", page])
    if figures:
        item["figures"] = figures


def select_physics(candidates, additions):
    def priority(task):
        row = task[0]
        previously_bundled = row[4] == "Fyziklani" and row[6] >= 2022
        return not previously_bundled, not bool(row[11] & 4), -row[6], row[0]

    seen = {re.sub(r"\s+", "", statement["text"]) for _, statement, _ in additions}
    remaining = COLLECTION_SIZE - len(additions)
    selected = []
    for task in sorted(candidates, key=priority):
        content = re.sub(r"\s+", "", task[1]["text"])
        if content in seen:
            continue
        selected.append(task)
        seen.add(content)
        if len(selected) == remaining:
            return selected
    raise ValueError(f"Could only find {len(selected)} of {remaining} distinct physics problems")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("papers", type=Path,
                        help="Directory with nz-YEAR-ROUND.pdf and nemotron-imo-bench.jsonl")
    parser.add_argument("--bank", type=Path, default=ROOT / "content" / "problem-bank")
    parser.add_argument("--output", type=Path, default=ROOT / "content" / "problem-open")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    additions = [*new_zealand(args.papers, args.output), *new_fykos(), *nemotron_math(args.papers)]
    physics = select_physics(archived_fykos(args.bank), additions)
    for _, data, solution in physics:
        copy_archive_figures(data, args.bank, args.output)
        copy_archive_figures(solution, args.bank, args.output)
    tasks = [*additions, *physics]
    if len({row[0] for row, _, _ in tasks}) != COLLECTION_SIZE:
        raise ValueError("The open collection must contain 1,000 unique problem IDs")
    tasks.sort(key=lambda item: (item[0][1], -item[0][6], item[0][4], item[0][0]))
    vocabularies = {field: {} for field in ("contests", "countries", "rounds", "languages", "topics")}
    for row, _, _ in tasks:
        for slot, field in [(4, "contests"), (5, "countries"), (8, "rounds"), (12, "languages"), (13, "topics")]:
            vocabulary = vocabularies[field]
            row[slot] = vocabulary.setdefault(row[slot], len(vocabulary))
    size = 64
    for start in range(0, len(tasks), size):
        shard = tasks[start:start + size]
        write_json(args.output / f"p{start // size}.json", {row[0]: data for row, data, _ in shard})
        solutions = {row[0]: solution for row, _, solution in shard if solution}
        if solutions:
            write_json(args.output / f"s{start // size}.json", solutions)
    write_json(args.output / "catalog.json", {
        "version": 1, "size": size, "rows": [row for row, _, _ in tasks],
        "added": [row[0] for row, _, _ in additions],
        **{field: list(vocabulary) for field, vocabulary in vocabularies.items()},
    })
    print(f"Bundled {len(tasks)} original problems.")


if __name__ == "__main__":
    main()
