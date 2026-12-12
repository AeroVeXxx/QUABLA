"""Assemble the static site with the published olympiad archive."""

import argparse
import json
import shutil
import tarfile
import tempfile
from collections import Counter
from pathlib import Path, PurePosixPath


ROOT = Path(__file__).resolve().parents[1]
SITE_LIMIT = 1_000_000_000
ARCHIVE_EXTENSIONS = {".json", ".png", ".jpg", ".jpeg", ".webp"}


def archive_member(member, destination):
    path = PurePosixPath(member.name)
    if (not path.parts or path.parts[0] != "problem-bank"
            or any(part.startswith(".") or "\\" in part or ":" in part for part in path.parts)
            or not (member.isdir() or member.isfile() and path.suffix.lower() in ARCHIVE_EXTENSIONS)):
        raise ValueError(f"Unexpected member in the problem bank: {member.name}")
    return tarfile.data_filter(member, destination)


def read_json(path):
    return json.loads(path.read_bytes())


def verify_bank(bank, open_bank):
    catalog = read_json(bank / "catalog.json")
    open_catalog = read_json(open_bank / "catalog.json")
    rows, size = catalog["rows"], catalog["size"]
    if catalog["version"] != 1 or open_catalog["version"] != 1 or not rows or size <= 0:
        raise ValueError("The release must contain a full version 1 problem bank.")

    subjects = {row[0]: row[14] for row in rows}
    if len(subjects) != len(rows):
        raise ValueError("The problem bank contains duplicate IDs.")
    for row in open_catalog["rows"]:
        subjects.setdefault(row[0], row[14])
    counts = Counter(subjects.values())
    if set(counts) != {"physics", "mathematics"}:
        raise ValueError("The full archive must include physics and mathematics.")

    figures = set()
    for start in range(0, len(rows), size):
        shard = start // size
        statements = read_json(bank / f"p{shard}.json")
        solution_file = bank / f"s{shard}.json"
        solutions = read_json(solution_file) if solution_file.is_file() else {}
        for row in rows[start:start + size]:
            problem_id, flags = row[0], row[11]
            if problem_id not in statements or flags & (2 | 16) and problem_id not in solutions:
                raise ValueError(f"Missing statement or solution for problem {problem_id}.")
        for records in (statements, solutions):
            for record in records.values():
                for key in ("figures", "sharedPages"):
                    figures.update("images/" + figure[1] for figure in record.get(key, ()))

    page_index = bank / "original-pages.json"
    if page_index.is_file():
        for pages in read_json(page_index).values():
            figures.update(page[1] for page in pages)
    for figure in figures:
        if not (bank / figure).is_file():
            raise ValueError(f"Missing problem illustration: {figure}")

    summary = {"version": 1, "openCount": len(open_catalog["rows"]), **counts}
    (bank / "summary.json").write_text(json.dumps(summary, separators=(",", ":")), encoding="utf-8")
    return counts, len(figures)


def build_site(archive, output):
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".quabla-pages-", dir=output.parent) as temporary:
        stage = Path(temporary) / "site"
        stage.mkdir()
        for filename in ("index.html", "google562257c8fdf64900.html"):
            shutil.copy2(ROOT / filename, stage)
        for directory in ("assets", "content", "css", "js", "vendor"):
            ignore = shutil.ignore_patterns("problem-bank", ".problem-bank-*") if directory == "content" else None
            shutil.copytree(ROOT / directory, stage / directory, ignore=ignore)
        content = stage / "content"
        with tarfile.open(archive, "r|gz") as bundle:
            bundle.extractall(content, filter=archive_member)
        counts, figures = verify_bank(content / "problem-bank", content / "problem-open")
        site_size = sum(path.stat().st_size for path in stage.rglob("*") if path.is_file())
        if site_size > SITE_LIMIT:
            raise ValueError(f"Site is {site_size:,} bytes and exceeds GitHub Pages' 1 GB limit.")
        stage.rename(output)
    print(f"Built {sum(counts.values()):,} problems, {figures:,} archive images, and {site_size:,} site bytes.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="quabla-problem-bank.tar.gz from the problem-archive release")
    parser.add_argument("output", type=Path, help="New directory for the deployable Pages site")
    args = parser.parse_args()
    if args.output.exists():
        parser.error(f"The output directory already exists: {args.output}")
    try:
        build_site(args.archive.resolve(), args.output.resolve())
    except (OSError, ValueError, tarfile.TarError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
