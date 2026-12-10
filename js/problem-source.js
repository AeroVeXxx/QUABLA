const englishPapers = new Set(["bmos.ukmt.org.uk", "cemc.uwaterloo.ca"]);

export function sourceEdition(address, number) {
  let source;
  try {
    source = new URL(address);
  } catch {
    return undefined;
  }
  if (source.protocol !== "https:") return undefined;

  const host = source.hostname.replace(/^www\./, "");
  const problem = Number(number);
  const imo = /^\/problems\/(202[4-6])\/$/.exec(source.pathname);
  if (host === "imo-official.org" && imo && Number.isInteger(problem) && problem >= 1 && problem <= 6) {
    const year = imo[1];
    const day = problem <= 3 ? 1 : 2;
    return { href: new URL("/assets/documents/problems/" + year + "/" + year + "_eng.pdf#page=" + day, source).href,
      format: "link", language: "en" };
  }

  if (host === "egmo.org" && /^\/egmos\/egmo\d+\/$/.test(source.pathname) &&
      Number.isInteger(problem) && problem >= 1 && problem <= 6) {
    const day = problem <= 3 ? 1 : 2;
    return { href: new URL("paper-day" + day + "-English.pdf", source).href,
      format: "pdf", language: "en" };
  }

  const file = source.searchParams.get("datei") || source.pathname;
  if (/\.pdf$/i.test(file)) {
    let language;
    if (host === "mathematik-olympiaden.de") language = "de";
    else if (englishPapers.has(host) || /(?:^|[_-])(?:en|eng|english)\.pdf$/i.test(file)) language = "en";
    return { href: source.href, format: "pdf", language };
  }

  if (host === "eulersolve.org" && /^\/ipho\/\d{4}\/[^/]+\/$/.test(source.pathname)) {
    return { href: source.href, format: "page", language: "en" };
  }
  return undefined;
}
