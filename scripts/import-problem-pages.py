"""Index original pages already present in the local Olympiad PDF collection."""

import argparse
import hashlib
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

import pypdfium2 as pdfium


ROOT = Path(__file__).resolve().parents[1]
PAGE = re.compile(r"(?:^|&)page=(\d+)(?:&|$)")
SAFE_ID = re.compile(r"[a-f0-9]{18}")


def sources(bank_dir, catalog):
    """Group link-only problems by their workbook source and recorded page."""
    by_document = defaultdict(list)
    for start in range(0, len(catalog["rows"]), catalog["size"]):
        shard = catalog["rows"][start:start + catalog["size"]]
        if all(row[11] & 1 for row in shard):
            continue
        records = json.loads((bank_dir / f"p{start // catalog['size']}.json").read_bytes())
        for row in shard:
            identifier = row[0]
            if row[11] & 1 or not SAFE_ID.fullmatch(identifier):
                continue
            url = records[identifier].get("source", "")
            address = urlsplit(url)
            if address.scheme != "https" or not address.hostname:
                continue
            match = PAGE.search(address.fragment)
            doc_url = address._replace(fragment="").geturl()
            by_document[doc_url].append((identifier, int(match[1]) if match else None))
    return by_document


def render_page(document, number, output):
    if output.is_file():
        return
    page = document[number - 1]
    try:
        bitmap = page.render(scale=2.15)
        try:
            temp = output.with_suffix(".tmp")
            bitmap.to_pil().save(temp, "PNG", compress_level=6)
            temp.replace(output)
        finally:
            bitmap.close()
    finally:
        page.close()


def available_pages(paper, start):
    if start is None:
        return range(1, len(paper) + 1) if len(paper) <= 8 else ()
    return (start,) if 1 <= start <= len(paper) else ()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdfs", type=Path, help="Existing PDF collection keyed by SHA-256 of the source URL")
    parser.add_argument("--bank", type=Path, default=ROOT / "content" / "problem-bank")
    args = parser.parse_args()
    if not args.pdfs.is_dir():
        parser.error(f"PDF collection directory does not exist: {args.pdfs}")
    catalog = json.loads((args.bank / "catalog.json").read_bytes())
    output = args.bank / "paper"
    manifest = {}
    errors = []
    documents = sources(args.bank, catalog)
    for url, records in documents.items():
        digest = hashlib.sha256(url.encode("utf-8")).hexdigest()
        pdf = args.pdfs / (digest + ".pdf")
        if not pdf.is_file():
            continue
        directory = output / digest[:24]
        directory.mkdir(parents=True, exist_ok=True)
        try:
            with pdfium.PdfDocument(pdf) as paper:
                for identifier, start in records:
                    images = []
                    for page in available_pages(paper, start):
                        name = f"{page}.png"
                        render_page(paper, page, directory / name)
                        images.append([page, f"paper/{directory.name}/{name}", 1])
                    if images:
                        manifest[identifier] = images
        except (OSError, pdfium.PdfiumError) as error:
            errors.append(f"{url}: {error}")

    if not manifest:
        raise SystemExit("No original pages were found in this PDF collection.")
    temp = args.bank / "original-pages.json.tmp"
    temp.write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    temp.replace(args.bank / "original-pages.json")
    print(f"Original pages indexed for {len(manifest):,} problems.")
    for error in errors:
        print(error)


if __name__ == "__main__":
    main()
