import { escape as esc, icon } from "./ui.js";
import { problemLanguage } from "./problems-language.js";
import { renderProblemText, originalLanguages, languageLabel, translateProblem, translationLinks } from "./problems-content.js";
import { demoBank, demoProblem, demoTitle } from "./problems-demo.js";
import { difficultyLevels, difficultyRange, rateProblems } from "./problem-difficulty.js";
import { sourceEdition } from "./problem-source.js";
import { capitalizeHeading } from "./heading-case.js";
import { problemTopicIcon } from "./problem-topic-icons.js";
import { loadProblemTags } from "./problem-tags.js";
import { loadOpenProblemCatalog, openProblemDirectory as openDirectory } from "./open-problem-catalog.js";

const directory = new URL("../content/problem-bank/", import.meta.url);
const demoAssets = new URL("../assets/", import.meta.url);
// BelPhO 2026, the second page of the official 9th, 10th and 11th grade papers.
const recoveredFigures = {
  "1a0c77bce01452b184": "9",
  "c891ee2f071bc12d9a": "10",
  "57f98536ba913faa51": "11",
};
const url = "#/problems";
const perPage = 24;
const storage = "quabla.problems.practice.v1";
const sciences = ["physics", "mathematics"];
const topicOrder = [
  "mechanics", "fluids", "waves", "thermal", "electricity", "optics", "modern",
  "astro", "experiment", "general-physics", "algebra", "geometry", "number",
  "discrete", "probability", "analysis", "general-math",
];
const extraFields = ["year", "contest", "country", "status"];
const selectFields = ["subject", "topic", "sub", ...extraFields];
const checkFields = ["diagrams", "worked", "full"];
const flagFor = { diagrams: 4, worked: 2 | 8 | 16, full: 1 };
const slots = { subject: 14, topic: 2, sub: 3, year: 6, contest: 4, country: 5 };
const regions = {
  Канада: "CA", Беларусь: "BY", Китай: "CN", Словакия: "SK", США: "US", Чехия: "CZ",
  Эстония: "EE", Австрия: "AT", Гонконг: "HK", Греция: "GR", Монголия: "MN", Нидерланды: "NL",
  Румыния: "RO", "Саудовская Аравия": "SA", "Северная Македония": "MK", Сингапур: "SG",
  Тайвань: "TW", Турция: "TR", Хорватия: "HR", ЮАР: "ZA", Япония: "JP", Казахстан: "KZ",
  Польша: "PL", Украина: "UA", Аргентина: "AR", Болгария: "BG", Великобритания: "GB",
  Вьетнам: "VN", Германия: "DE", Индия: "IN", Иран: "IR", Испания: "ES", Италия: "IT",
  Молдова: "MD", "Новая Зеландия": "NZ", Россия: "RU", Сербия: "RS", Словения: "SI",
  Таиланд: "TH", Филиппины: "PH", Франция: "FR", Швейцария: "CH", Мексика: "MX",
  "Южная Корея": "KR", Европа: "150", Азия: "142", Международная: "001", "Международная подборка": "001",
  "Северная Европа": "154",
};
const regionGroups = {
  "Азия и Океания": "asiaOceania", "Балканы": "balkans", "Бенилюкс": "benelux",
  "Португалоязычные страны": "lusophone", "СССР": "soviet",
  "Центральная Европа": "centralEurope", "Иберо-Америка": "iberoAmerica", "Балтия": "baltics",
  "Северная Европа и Балтия": "nordicBaltic",
};
const roundNames = {
  "Этап не указан в источнике": "unknown", "год публикации сборника": "published",
  "Тренировочная подборка": "training", "Олимпиадная подборка": "olympiadCollection",
  "Старшая лига": "senior", "Младшая лига": "junior", "Короткий список": "shortlist",
  "республиканский финал": "national", "Финал": "final", "Теория": "theory", "эксперимент": "practical",
  "Командный тур": "team", "школьный": "school", "краевой": "regional", "городской": "city",
  "Региональный": "regional", "заочный отбор": "remote", "отбор": "qualifier",
  "районный": "district", "старшая группа": "senior", "младшая группа": "junior", "открытый тур": "openRound",
  "Серия": "series", "День": "day",
};
const roundLabels = new Map(Object.entries(roundNames).map(([name, key]) => [name.toLowerCase(), key]));
const roundPattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...roundLabels.keys()].join("|")})(?![\\p{L}\\p{N}])`, "giu");
const ordinalRoundPattern = /\b(\d+)(?:-(?:й|я))?\s+(?:этап|тур)(?!\p{L})/giu;

const cache = new Map();
let catalog;
let originalPages;
let figureRepairs;
let practice;

function readPractice() {
  try {
    const state = JSON.parse(localStorage.getItem(storage));
    return { saved: new Set(state?.saved ?? []), solved: new Set(state?.solved ?? []) };
  } catch {
    return { saved: new Set(), solved: new Set() };
  }
}

function changePractice(key, id) {
  const status = practice[key];
  if (status.has(id)) status.delete(id);
  else status.add(id);
  try {
    localStorage.setItem(storage, JSON.stringify({ saved: [...practice.saved], solved: [...practice.solved] }));
  } catch {
    // The current session can still track practice with storage disabled.
  }
}

async function json(file, base = directory) {
  const response = await fetch(new URL(file, base));
  if (response.status === 404 && file === "catalog.json") return null;
  if (!response.ok) throw new Error(`Problem archive: ${response.status} (${file})`);
  return response.json();
}

function combineCatalogs(local, open) {
  if (!local && !open) return demoBank();
  const bank = local || open;
  bank.localCount = local?.rows.length ?? 0;
  bank.openSize = open?.size;
  bank.openPositions = new Map((open?.rows ?? []).map((row, index) => [row[0], index]));
  bank.added = new Set(open?.added ?? []);
  bank.bundledOnly = !local;
  if (!local || !open) return bank;

  const vocabularies = [[4, "contests"], [5, "countries"], [8, "rounds"], [12, "languages"], [13, "topics"]];
  const indexes = vocabularies.map(([slot, field]) => {
    const values = new Map(local[field].map((value, index) => [value, index]));
    const lookup = open[field].map(value => {
      if (!values.has(value)) {
        values.set(value, local[field].length);
        local[field].push(value);
      }
      return values.get(value);
    });
    return [slot, lookup];
  });
  const originalIds = new Set(local.rows.map(row => row[0]));
  for (const row of open.rows) {
    if (originalIds.has(row[0])) continue;
    const task = [...row];
    for (const [slot, lookup] of indexes) task[slot] = lookup[row[slot]];
    local.rows.push(task);
  }
  return bank;
}

function summarizeSciences(rows) {
  const byScience = new Map(sciences.map(subject => [subject, { count: 0, topics: new Map() }]));
  for (const row of rows) {
    const science = byScience.get(row[14]);
    science.count++;
    if (!science.topics.has(row[2])) science.topics.set(row[2], { count: 0, subs: new Map() });
    const topic = science.topics.get(row[2]);
    topic.count++;
    topic.subs.set(row[3], (topic.subs.get(row[3]) ?? 0) + 1);
  }
  return byScience;
}

function loadCatalog() {
  return catalog ??= Promise.all([json("catalog.json"), loadOpenProblemCatalog()])
    .then(([local, open]) => combineCatalogs(local, open)).then(bank => {
    if (!Array.isArray(bank.rows) || (!bank.demo && bank.version !== 1)) throw new Error("Invalid problem catalog");
    bank.positions = new Map(bank.rows.map((row, index) => [row[0], index]));
    bank.difficulties = rateProblems(bank);
    bank.titleLanguages = bank.languages.map(value => originalLanguages(value)[0]);
    bank.sourceTopicNames = new Map();
    bank.sourceTopics = bank.topics.map(raw => {
      const topics = raw.split(";").map(value => value.trim()).filter(Boolean);
      return [...new Set(topics.map(topic => {
        const key = normalize(topic);
        if (!bank.sourceTopicNames.has(key)) bank.sourceTopicNames.set(key, capitalizeHeading(topic));
        return key;
      }))];
    });
    bank.byScience = summarizeSciences(bank.rows);
    return bank;
  }).catch(error => {
    catalog = undefined;
    throw error;
  });
}

function detail(bank, id, locale, solution) {
  if (bank.demo) return Promise.resolve(demoProblem(id, locale.index, solution));
  const index = bank.positions.get(id);
  const openIndex = bank.openPositions.get(id);
  const fromOpen = openIndex !== undefined && index >= bank.localCount;
  const shard = fromOpen ? Math.floor(openIndex / bank.openSize) : Math.floor(index / bank.size);
  const file = (solution ? "s" : "p") + shard + ".json";
  const base = fromOpen ? openDirectory : directory;
  const key = new URL(file, base).href;
  const recent = cache.get(key);
  cache.delete(key);
  const data = recent ?? json(file, base).catch(error => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, data);
  if (cache.size > 14) cache.delete(cache.keys().next().value);
  return data.then(records => records[id]);
}

function archivedPages() {
  return originalPages ??= fetch(new URL("original-pages.json", directory))
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}));
}

function repairedFigures() {
  return figureRepairs ??= Promise.all(["figure-html.json", "figure-fykos.json", "figure-ipho.json", "figure-belpho-pdf.json", "figure-repairs.json", "figure-aliases.json", "figure-compound.json", "figure-unnumbered.json"].map(file =>
    fetch(new URL(file, directory)).then(response => response.ok ? response.json() : {}).catch(() => ({}))))
    .then(([html, fykos, ipho, belpho, pages, aliases, compounds, unnumbered]) => {
      for (const batch of [fykos, ipho, belpho, pages, aliases, compounds, unnumbered]) {
        for (const [id, images] of Object.entries(batch)) html[id] = [...(html[id] ?? []), ...images];
      }
      return html;
    });
}

function localizedRound(value, { label, number }) {
  if (!value) return label("unknown");
  const translated = value.replace(roundPattern, part => label(roundLabels.get(part.toLowerCase())));
  return translated.replace(ordinalRoundPattern, (_, index) => label("roundOrdinal").replace("{n}", number.format(index)));
}

function localizedContest(value, language) {
  if (!value) return language.label("unknown");
  const city = /^Городская олимпиада(?: \(([^)]+)\))?$/iu.exec(value);
  if (city) return language.label("cityOlympiad") + (city[1] ? ` (${localizedRound(city[1], language)})` : "");
  if (value === "Республиканская олимпиада") return language.label("republicOlympiad");
  return value.replace(/олимпиадная подготовка/giu, language.label("olympiadTraining"));
}

function contestMetadata(bank, row, language) {
  const { label } = language;
  const [, , , , contest, country, year, grade, round, problem, , , sourceIndex] = row;
  const rawRound = bank.rounds[round] || "";
  const publication = /год публикации сборника/i.test(rawRound);
  const stage = rawRound.replace(/(?:\s*·\s*)?год публикации сборника/i, "").trim();
  const sourceLanguages = originalLanguages(bank.languages[sourceIndex]);
  return [
    ["contest", localizedContest(bank.contests[contest], language)],
    [publication ? "published" : "year", year || label("unknown")],
    ["round", localizedRound(stage, language)],
    ["country", bank.countries[country] ? optionName("country", country, bank, language) : ""],
    ["grade", grade],
    ["number", problem],
    ["originalLanguage", sourceLanguages.map(code => languageLabel(code, language.locale)).join(" · ")],
  ];
}

function linkTo(params) {
  const query = params.toString();
  return url + (query ? "?" + query : "");
}

function normalize(text) {
  return String(text).normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
}

function queryTerms(text) {
  return normalize(text || "").split(" ").filter(Boolean);
}

function action(label, symbol, attrs = "") {
  return `<button type="button" class="problem-button" ${attrs}>${symbol ? icon(symbol) : ""}${esc(label)}</button>`;
}

function external(url, label) {
  if (!/^https?:\/\//i.test(url ?? "")) return "";
  return `<a class="problem-button problem-external" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${icon("external")}</a>`;
}

function title(bank, row, language) {
  if (bank.demo) return demoTitle(row[0], language.index);
  return row[10] ? capitalizeHeading(row[10], bank.titleLanguages[row[12]] ?? language.locale) :
    numberedTitle(row[9], language);
}

function numberedTitle(number, language) {
  return `${language.label("problem")}${number ? " #" + number : ""}`;
}

function decorateTitle(heading) {
  const text = heading.textContent;
  if (!/[$\\]/.test(text)) return;
  const delimiters = [...text.matchAll(/(?<!\\)\$/g)];
  const last = delimiters.at(-1);
  const complete = delimiters.length % 2 === 1 && text.endsWith("…")
    ? text.slice(0, last.index).trimEnd() + "…"
    : text;
  renderProblemText(heading, complete);
}

function context(locale) {
  return {
    ...problemLanguage(locale), locale,
    number: new Intl.NumberFormat(locale),
    collator: new Intl.Collator(locale, { numeric: true, sensitivity: "base" }),
    region: new Intl.DisplayNames(locale, { type: "region" }),
  };
}

function sourceTopicName(bank, key, language) {
  return language.tagLabels.get(key) ?? bank.sourceTopicNames.get(key);
}

function optionName(field, key, bank, language) {
  const { label, region } = language;
  if (field === "contest") return localizedContest(bank.contests[key], language);
  if (field === "country") {
    const name = bank.countries[key];
    if (regionGroups[name]) return label(regionGroups[name]);
    if (name === "Чехия, Польша, Словакия") return ["CZ", "PL", "SK"].map(code => region.of(code)).join(", ");
    if (name === "Международная — Казахстан") return region.of("001") + " · " + region.of("KZ");
    return regions[name] ? region.of(regions[name]) : name || label("unknown");
  }
  if (field === "year") return key || label("unknown");
  return label(key);
}

function select(field, items, filters, language) {
  const { label } = language;
  const current = filters.get(field) || "";
  const options = items.map(([key, text]) => `<option value="${esc(key)}"${current === key ? " selected" : ""}>${esc(text)}</option>`);
  return `<label class="problem-select"><span>${esc(label(field))}</span><select name="${field}"><option value="">${esc(label("all"))}</option>${options.join("")}</select></label>`;
}

function valuesFor(field, rows, bank, language) {
  if (field === "status") return ["unsolved", "saved", "solved"].map(key => [key, language.label(key)]);
  const keys = new Set(rows.map(row => String(row[slots[field]] ?? "")));
  if (field === "year") {
    const sorted = [...keys].filter(Boolean).sort((a, b) => Number(b) - Number(a));
    if (keys.has("")) sorted.push("0");
    return sorted.map(key => [key, key === "0" ? language.label("unknown") : key]);
  }
  return [...keys].map(key => [key, optionName(field, key, bank, language)])
    .sort((a, b) => language.collator.compare(a[1], b[1]));
}

function filteredRows(rows, bank, filters, language, searchIndex) {
  const terms = queryTerms(filters.get("q"));
  const restrictions = selectFields.filter(field => field !== "status" && filters.get(field))
    .map(field => [slots[field], filters.get(field)]);
  const checks = checkFields.filter(field => filters.get(field) === "1");
  const status = filters.get("status");
  const sourceTopic = normalize(filters.get("tag") || "");
  const [min, max] = difficultyRange(filters);
  const addedOnly = filters.get("added") === "1";
  return rows.filter(row => {
    if (addedOnly && !bank.added?.has(row[0])) return false;
    const level = bank.difficulties.get(row[0]);
    if (level < min || level > max) return false;
    if (sourceTopic && !bank.sourceTopics[row[13]].includes(sourceTopic)) return false;
    if (restrictions.some(([slot, value]) => String(row[slot] ?? 0) !== value)) return false;
    if (checks.some(field => !(row[11] & flagFor[field]))) return false;
    if (status === "saved" && !practice.saved.has(row[0]) || status === "solved" && !practice.solved.has(row[0])
        || status === "unsolved" && practice.solved.has(row[0])) return false;
    if (!terms.length) return true;
    let index = searchIndex.get(row[0]);
    if (!index) {
      index = normalize([
        title(bank, row, language), optionName("contest", row[4], bank, language), bank.contests[row[4]], bank.topics[row[13]], row[9],
        ...bank.sourceTopics[row[13]].map(key => sourceTopicName(bank, key, language)),
        optionName("country", row[5], bank, language), language.label(row[2]), language.label(row[3]),
      ].join(" "));
      searchIndex.set(row[0], index);
    }
    return terms.every(word => index.includes(word));
  });
}

function difficulty(level, original, { label, number }) {
  return `<div class="problem-difficulty" data-level="${level}" style="--problem-score:${level * 10}%" title="${esc(label("sourceLevel"))} ${number.format(original)}/5">
    <span>${esc(label("level"))}</span>
    <strong>${number.format(level)}<small>/${number.format(10)}</small></strong>
    <i aria-hidden="true"></i>
  </div>`;
}

function problemCard(bank, row, language, pinned = false) {
  const { label } = language;
  const [id, level, topic, sub, , , , , , number, , flags, , , subject] = row;
  const facts = contestMetadata(bank, row, language);
  const truncated = !bank.demo && row[10].endsWith("…");
  const headingLanguage = !bank.demo && !truncated && row[10] && bank.titleLanguages[row[12]];
  const heading = truncated
    ? numberedTitle(number, language) : title(bank, row, language);
  return `<article class="problem-card" data-problem="${esc(id)}" data-subject="${esc(subject)}" aria-labelledby="problem-title-${esc(id)}"${pinned ? ' data-pinned tabindex="-1"' : ""}>
    <header class="problem-card-header">
      <div class="problem-card-identity">
        <p class="problem-classification">${[subject, topic, ...(sub === "general" ? [] : [sub])].map(key => esc(label(key))).join(" · ")}</p>
        <h3 id="problem-title-${esc(id)}"${headingLanguage ? ` lang="${esc(headingLanguage)}"` : ""}>${esc(heading)}</h3>
        <dl class="problem-card-meta">${facts.filter(([, value]) => value).map(([key, value]) =>
          `<div data-problem-meta="${key}"><dt>${esc(label(key === "number" ? "problemNumber" : key))}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
      </div>
      <div class="problem-card-aside">
        ${difficulty(bank.difficulties.get(id), level, language)}
        ${pinned ? action(label("close"), "close", "data-dismiss-problem") : ""}
      </div>
    </header>
    <div class="problem-card-body" data-card-body aria-busy="true">
      <p class="problem-card-loading">${esc(label(flags & 1 ? "loading" : "outside"))}</p>
    </div>
  </article>`;
}

function subtopicButton(topic, subtopic, name, count, number) {
  return `<button class="problem-subtopic" type="button" data-topic="${esc(topic)}" data-subtopic="${esc(subtopic)}" aria-pressed="false">${esc(name)} <span>${number.format(count)}</span></button>`;
}

function sortedSubtopics(data, language) {
  return [...data.subs].sort(([a], [b]) =>
    Number(a === "general") - Number(b === "general") || language.collator.compare(language.label(a), language.label(b)));
}

function topicGroups(byScience, filters, language) {
  const { label, number, collator } = language;
  const subject = filters.get("subject");
  const chosen = filters.get("topic");
  const terms = queryTerms(filters.get("q"));
  const matches = name => terms.every(term => normalize(name).includes(term));
  return sciences.flatMap(key => {
    const science = byScience.get(key);
    if (subject && subject !== key) return [];
    const tiles = [];
    const suggestions = [];
    const panelId = `problem-subtopics-${key}`;
    const topics = [...science.topics].sort(([a], [b]) =>
      topicOrder.indexOf(a) - topicOrder.indexOf(b) || collator.compare(label(a), label(b)));
    for (const [topic, data] of topics) {
      const name = label(topic);
      const open = topic === chosen;
      const matchingSubs = terms.length ? sortedSubtopics(data, language)
        .filter(([sub]) => sub !== "general" && matches(name + " " + label(sub))) : [];
      if (!open && terms.length && !matches(name) && !matchingSubs.length) continue;
      tiles.push(`<button class="problem-topic-tile" type="button" data-topic="${esc(topic)}" aria-expanded="false" aria-controls="${panelId}">
        <span class="problem-topic-mark" aria-hidden="true">${problemTopicIcon(topic)}</span>
        <span><strong>${esc(name)}</strong><small>${number.format(data.count)}</small></span>
        <span class="problem-topic-icon" aria-hidden="true"><svg viewBox="0 0 14 14" fill="none" focusable="false"><path d="m3.5 5.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </button>`);
      if (!open) {
        for (const [sub, count] of matchingSubs) suggestions.push(subtopicButton(topic, sub, label(sub), count, number));
      }
    }
    return tiles.length ? [`<section class="problem-topic-group" data-subject="${esc(key)}">
      <h3>${esc(label(key))}</h3>
      <div class="problem-topic-grid">${tiles.join("")}</div>
      <div id="${panelId}" class="problem-topic-panel" data-open-topic="" hidden inert>
        <div class="problem-subtopics" role="group" aria-label="${esc(label("sub"))}"></div>
      </div>
      ${suggestions.length ? `<div class="problem-subtopics" role="group" aria-label="${esc(label("sub"))}">${suggestions.join("")}</div>` : ""}
    </section>`] : [];
  }).join("");
}

function updateTopicPanel(panel, topic, activeSub, data, language, animate) {
  const body = panel.firstElementChild;
  if (panel.dataset.openTopic !== topic) {
    const from = panel.hidden ? 0 : panel.getBoundingClientRect().height;
    panel.getAnimations?.().forEach(animation => animation.cancel());
    panel.dataset.openTopic = topic;
    panel.inert = !topic;
    if (topic) {
      const { label, number } = language;
      body.innerHTML = [
        subtopicButton(topic, "", label("wholeTopic"), data.count, number),
        ...sortedSubtopics(data, language).map(([sub, count]) => subtopicButton(topic, sub, label(sub), count, number)),
      ].join("");
    }
    panel.hidden = false;
    const to = topic ? body.getBoundingClientRect().height : 0;
    const finish = () => {
      panel.hidden = !topic;
      panel.removeAttribute("data-resizing");
    };
    if (animate && panel.animate && from !== to) {
      panel.setAttribute("data-resizing", "");
      const animation = panel.animate([{ height: `${from}px` }, { height: `${to}px` }], {
        duration: topic ? 240 : 190,
        easing: "cubic-bezier(.22,.72,.24,1)",
      });
      animation.onfinish = finish;
    } else {
      finish();
    }
  }
  if (topic) for (const button of body.children) {
    button.setAttribute("aria-pressed", String(button.dataset.subtopic === activeSub));
  }
}

function listView(page, bank, filters, language, signal) {
  const { label, number } = language;
  const { rows, byScience } = bank;
  const searchIndex = new Map();
  const at = filters.get("subject");
  const browseTopics = at || filters.has("topic") || filters.get("q");
  const subjectRows = at ? rows.filter(row => row[14] === at) : rows;
  const levelOptions = difficultyLevels.map(level => `<option value="${level}">${number.format(level)}</option>`).join("");
  page.innerHTML = `<header class="problem-heading">
    <div class="problem-heading-inner">
      <div class="problem-heading-title">
        <p class="problem-kicker">${esc(label(bank.demo ? "demo" : bank.bundledOnly ? "openArchive" : "archive"))}</p>
        <h1 tabindex="-1" data-problem-top>${esc(label("problems"))}</h1>
        ${bank.demo ? `<p class="problem-lead">${esc(label("sampleNote"))}</p>` : ""}
      </div>
      <form class="problem-search" role="search">
        <input type="search" name="q" maxlength="140" autocomplete="off" spellcheck="false" aria-label="${esc(label("search"))}" placeholder="${esc(label("search"))}" value="${esc(filters.get("q") || "")}">
        <button type="submit" aria-label="${esc(label("search"))}">${icon("search")}</button>
      </form>
    </div>
    <div class="problem-science" role="group" aria-label="${esc(label("subject"))}">
      ${["", ...sciences].map(subject =>
        `<button type="button" data-science="${esc(subject)}" data-subject="${esc(subject)}" aria-pressed="false">
          ${icon(subject === "physics" ? "resonance" : subject ? "formula" : "problems")}
          <strong>${esc(label(subject || "bothSubjects"))}</strong>
          <span></span>
        </button>`).join("")}
    </div>
  </header>
  <div class="problem-browser">
    <details class="problem-topics"${browseTopics ? " open" : ""}>
      <summary><span>${icon("tree")}${esc(label("browseTopics"))}</span><span class="problem-caret">${icon("chevron")}</span></summary>
      <div data-topic-groups></div>
    </details>
    <details class="problem-topics problem-source-topics"${filters.has("tag") ? " open" : ""}>
      <summary><span>${icon("catalog")}${esc(label("sourceTopics"))}<small data-source-tag-total></small></span><span class="problem-caret">${icon("chevron")}</span></summary>
      <div class="problem-source-topics-content">
        <input class="problem-tag-search" type="search" data-tag-search aria-label="${esc(label("findSourceTopic"))}" placeholder="${esc(label("findSourceTopic"))}">
        <div class="problem-source-tag-list" data-source-tag-list></div>
        ${action(label("moreTopics"), "plus", "data-more-topics hidden")}
      </div>
    </details>
    <section class="problem-results" aria-labelledby="problem-results-title">
      <div class="problem-result-bar">
        <div><h2 id="problem-results-title" tabindex="-1"></h2><output data-count aria-live="polite"></output></div>
        <div class="problem-result-tools">
          ${bank.added?.size ? action(label("addedTasks"), "plus", 'data-added aria-pressed="false"') : ""}
          ${action(label("filters"), "filter", 'data-filters aria-controls="problem-facets" aria-expanded="false"')}
          <label class="problem-sort"><span class="sr-only">${esc(label("sort"))}</span><select name="sort">
            ${["easy", "hard", "newest"].map(value => `<option value="${value}"${filters.get("sort") === value ? " selected" : ""}>${esc(label(value))}</option>`).join("")}
          </select></label>
          ${action(label("random"), "dice", "data-random")}
        </div>
      </div>
      <section class="problem-levels" aria-labelledby="problem-level-title">
        <div class="problem-level-control">
          <div class="problem-level-heading"><h3 id="problem-level-title">${esc(label("level"))}</h3>
            <span class="problem-level-value" data-level-value></span>
          </div>
          <div class="problem-level-steps" role="group" aria-labelledby="problem-level-title">
            ${difficultyLevels.map(level =>
              `<button type="button" data-difficulty="${level}" aria-label="${esc(label("level"))} ${number.format(level)}" aria-pressed="false">${number.format(level)}</button>`).join("")}
          </div>
        </div>
        <div class="problem-level-bounds">
          <label class="problem-select"><span>${esc(label("levelFrom"))}</span><select name="min">${levelOptions}</select></label>
          <label class="problem-select"><span>${esc(label("levelTo"))}</span><select name="max">${levelOptions}</select></label>
        </div>
        <details class="problem-level-guide"><summary aria-label="${esc(label("levelGuide"))}" title="${esc(label("levelGuide"))}">${icon("info")}</summary>
          <p>${esc(label("levelNote"))}</p></details>
      </section>
      <div class="problem-facets" id="problem-facets" hidden>
        <form class="problem-filter-form">
          <div class="problem-filter-controls">${extraFields.map(field => {
            const choices = field === "status" ? rows : subjectRows;
            return select(field, valuesFor(field, choices, bank, language), filters, language);
          }).join("")}</div>
          <div class="problem-filter-footer">
            <div class="problem-checks">${checkFields.map(field => `<label><input type="checkbox" name="${field}"${filters.get(field) === "1" ? " checked" : ""}><span>${esc(label(field))}</span></label>`).join("")}</div>
            ${action(label("reset"), "reset", "data-reset")}
          </div>
        </form>
      </div>
      <div data-selected-problem></div>
      <div data-results></div>
      <div class="problem-pagination" data-pagination></div>
    </section>
  </div>
  <button class="problem-back-top" type="button" data-back-top aria-label="${esc(label("backTop"))}" title="${esc(label("backTop"))}" aria-hidden="true" tabindex="-1">
    ${icon("back-top")}<span>${esc(label("backTop"))}</span>
  </button>`;
  const form = page.querySelector(".problem-filter-form");
  const searchForm = page.querySelector(".problem-search");
  const topicPicker = page.querySelector(".problem-topics");
  const topicContent = page.querySelector("[data-topic-groups]");
  const sourcePicker = page.querySelector(".problem-source-topics");
  const sourceChoices = page.querySelector("[data-source-tag-list]");
  const tagSearch = page.querySelector("[data-tag-search]");
  const moreTopics = page.querySelector("[data-more-topics]");
  const selected = page.querySelector("[data-selected-problem]");
  const resultElement = page.querySelector("[data-results]");
  const resultTitle = page.querySelector("#problem-results-title");
  const count = page.querySelector("[data-count]");
  const pagination = page.querySelector("[data-pagination]");
  const search = page.querySelector("[name=q]");
  const sort = page.querySelector("[name=sort]");
  const random = page.querySelector("[data-random]");
  const filterButton = page.querySelector("[data-filters]");
  const filterPanel = page.querySelector(".problem-facets");
  const addedButton = page.querySelector("[data-added]");
  const minimum = page.querySelector("[name=min]");
  const maximum = page.querySelector("[name=max]");
  const levelValue = page.querySelector("[data-level-value]");
  const steps = [...page.querySelectorAll("[data-difficulty]")];
  const backTop = page.querySelector("[data-back-top]");
  const pageTitle = page.querySelector("[data-problem-top]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const open = figureViewer(page, language, signal);
  let matches = [];
  let activePage = 1;
  let lastPage = 1;
  let timer;
  let cards;
  let observer;
  let tagCount = 36;
  let tagScope = "";
  let topicLayout = "";
  let availableTags = [];

  function writeRoute() {
    history.replaceState(history.state, "", linkTo(filters));
  }

  function drawTopics() {
    for (const button of page.querySelectorAll("[data-science]")) {
      const subject = button.dataset.science;
      button.setAttribute("aria-pressed", String(subject === (filters.get("subject") || "")));
      button.lastElementChild.textContent = number.format(subject ? byScience.get(subject).count : rows.length);
    }
    sourcePicker.querySelector("[data-source-tag-total]").textContent = number.format(bank.sourceTopicNames.size);
    const topic = filters.get("topic") || "";
    const sub = filters.get("sub") || "";
    const query = filters.get("q") || "";
    const nextLayout = JSON.stringify([filters.get("subject"), query, query ? topic : ""]);
    const animate = Boolean(topicLayout) && !motion.matches;
    if (topicLayout !== nextLayout) {
      topicLayout = nextLayout;
      topicContent.innerHTML = topicGroups(byScience, filters, language);
    }
    for (const group of topicContent.children) {
      const data = byScience.get(group.dataset.subject).topics.get(topic);
      for (const button of group.querySelectorAll(".problem-topic-tile")) {
        button.setAttribute("aria-expanded", String(button.dataset.topic === topic));
      }
      updateTopicPanel(group.querySelector(".problem-topic-panel"), data ? topic : "", sub, data, language, animate);
    }
    topicPicker.hidden = !topicContent.firstElementChild;
    if (sourcePicker.open) drawArchiveTopics();
  }

  function drawArchiveTopics() {
    const [subject, topic, sub] = ["subject", "topic", "sub"].map(key => filters.get(key) || "");
    const scope = JSON.stringify([subject, topic, sub]);
    if (scope !== tagScope) {
      tagScope = scope;
      tagCount = 36;
      const totals = new Map();
      for (const row of rows) {
        if ((subject && subject !== row[14]) || (topic && topic !== row[2]) || (sub && sub !== row[3])) continue;
        for (const key of bank.sourceTopics[row[13]]) totals.set(key, (totals.get(key) ?? 0) + 1);
      }
      availableTags = [...totals].map(([key, total]) => {
        const name = sourceTopicName(bank, key, language);
        return { key, name, search: key + " " + normalize(name), total };
      })
        .sort((a, b) => b.total - a.total || language.collator.compare(a.name, b.name));
    }
    const active = normalize(filters.get("tag") || "");
    const words = queryTerms(tagSearch.value);
    const tags = availableTags.filter(entry => words.every(word => entry.search.includes(word)));
    const current = tags.findIndex(entry => entry.key === active);
    if (current > 0) tags.unshift(...tags.splice(current, 1));
    sourceChoices.innerHTML = tags.length ? tags.slice(0, tagCount).map(entry =>
      `<button class="problem-subtopic" type="button" data-source-tag="${esc(entry.key)}" aria-pressed="${entry.key === active}">
        ${esc(entry.name)} <span>${number.format(entry.total)}</span>
      </button>`).join("") : `<p>${esc(label("noTopics"))}</p>`;
    moreTopics.hidden = tags.length <= tagCount;
  }

  function draw() {
    cards?.abort();
    observer?.disconnect();
    cards = new AbortController();
    const cardSignal = cards.signal;
    matches = filteredRows(rows, bank, filters, language, searchIndex);
    const [min, max] = difficultyRange(filters);
    addedButton?.setAttribute("aria-pressed", String(filters.get("added") === "1"));
    minimum.value = min;
    maximum.value = max;
    levelValue.textContent = min === max ? `${number.format(min)} / ${number.format(10)}` : `${number.format(min)}–${number.format(max)}`;
    for (const button of steps) {
      const level = Number(button.dataset.difficulty);
      button.toggleAttribute("data-in-range", level >= min && level <= max && (min !== 1 || max !== 10));
      button.setAttribute("aria-pressed", String(level === min && level === max));
    }
    const ordering = filters.get("sort");
    const withStatementFirst = (a, b) => (b[11] & 1) - (a[11] & 1);
    if (ordering === "newest") matches.sort((a, b) => (b[6] ?? 0) - (a[6] ?? 0) || withStatementFirst(a, b));
    else {
      const direction = ordering === "hard" ? -1 : 1;
      matches.sort((a, b) => (bank.difficulties.get(a[0]) - bank.difficulties.get(b[0])) * direction || withStatementFirst(a, b));
    }
    lastPage = Math.max(1, Math.ceil(matches.length / perPage));
    activePage = Math.min(lastPage, Math.max(1, Number.parseInt(filters.get("page"), 10) || 1));
    const start = (activePage - 1) * perPage;
    const end = Math.min(start + perPage, matches.length);
    const pinned = filters.get("problem");
    const pinnedRow = bank.rows[bank.positions.get(pinned)];
    resultTitle.textContent = sourceTopicName(bank, normalize(filters.get("tag") || ""), language) ||
      label(filters.get("sub") || filters.get("topic") || "results");
    count.textContent = matches.length ? `${number.format(start + 1)}–${number.format(end)} / ${number.format(matches.length)}` : "0";
    const activeFilters = [...extraFields, ...checkFields].filter(key => filters.has(key)).length;
    filterButton.lastChild.textContent = label("filters") + (activeFilters ? ` · ${number.format(activeFilters)}` : "");
    random.disabled = !matches.length;
    selected.innerHTML = pinnedRow ? problemCard(bank, pinnedRow, language, true) :
      pinned ? `<p class="problem-empty">${esc(label("missing"))} ${action(label("close"), "close", "data-dismiss-problem")}</p>` : "";
    const pageRows = matches.slice(start, end);
    resultElement.innerHTML = matches.length ?
      `<ol class="problem-list">${pageRows.filter(row => row[0] !== pinned).map(row => `<li>${problemCard(bank, row, language)}</li>`).join("")}</ol>` :
      `<p class="problem-empty">${esc(label("none"))}</p>`;
    pagination.hidden = lastPage === 1;
    pagination.innerHTML = lastPage === 1 ? "" :
      `${action(label("previous"), "prev", "data-step=-1" + (activePage === 1 ? " disabled" : ""))}
       <span>${number.format(activePage)} / ${number.format(lastPage)}</span>
       ${action(label("next"), "arrow", "data-step=1" + (activePage === lastPage ? " disabled" : ""))}`;
    for (const heading of page.querySelectorAll(".problem-card h3")) decorateTitle(heading);
    const load = card => {
      const id = card.dataset.problem;
      const row = bank.rows[bank.positions.get(id)];
      fillCard(card, bank, row, language, cardSignal, open);
    };
    const entries = [...page.querySelectorAll("[data-problem]")];
    const immediate = entries.splice(0, 2);
    for (const card of immediate) load(card);
    if (!("IntersectionObserver" in window)) {
      for (const card of entries) load(card);
      return;
    }
    observer = new IntersectionObserver(records => {
      for (const record of records) {
        if (!record.isIntersecting || cardSignal.aborted) continue;
        observer.unobserve(record.target);
        load(record.target);
      }
    }, { rootMargin: "540px 0px" });
    for (const card of entries) observer.observe(card);
  }

  function refreshOptions(field, rows) {
    const node = form.elements.namedItem(field);
    const options = valuesFor(field, rows, bank, language);
    if (!options.some(([key]) => key === filters.get(field))) filters.delete(field);
    node.replaceChildren(new Option(label("all"), ""), ...options.map(([key, name]) => new Option(name, key)));
    node.value = filters.get(field) || "";
  }

  function refreshSources() {
    const subject = filters.get("subject");
    const subjectRows = subject ? rows.filter(row => row[14] === subject) : rows;
    for (const field of ["year", "contest", "country"]) refreshOptions(field, subjectRows);
  }

  function updateResults(topics = false) {
    filters.delete("page");
    filters.delete("problem");
    writeRoute();
    if (topics) drawTopics();
    draw();
  }

  function apply(field, value) {
    if (value && !(field === "sort" && value === "easy")) filters.set(field, value);
    else filters.delete(field);
    updateResults(field === "q");
  }

  function setDifficulty(min, max) {
    if (min === 1) filters.delete("min");
    else filters.set("min", String(min));
    if (max === 10) filters.delete("max");
    else filters.set("max", String(max));
    updateResults();
  }

  function updateBackTop() {
    const visible = scrollY > Math.max(320, innerHeight * .6);
    if (backTop.hasAttribute("data-visible") === visible) return;
    backTop.toggleAttribute("data-visible", visible);
    backTop.setAttribute("aria-hidden", String(!visible));
    backTop.tabIndex = visible ? 0 : -1;
  }

  function revealPinned() {
    const card = selected.querySelector("[data-pinned]");
    if (card) {
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: "start" });
    }
  }

  form.addEventListener("submit", event => event.preventDefault(), { signal });
  form.addEventListener("change", event => {
    const input = event.target;
    if (input.name) apply(input.name, input.type === "checkbox" ? input.checked ? "1" : "" : input.value);
  }, { signal });
  search.addEventListener("input", () => {
    clearTimeout(timer);
    if (search.value.trim()) topicPicker.open = true;
    timer = setTimeout(() => apply("q", search.value.trim()), 130);
  }, { signal });
  searchForm.addEventListener("submit", event => {
    event.preventDefault();
    clearTimeout(timer);
    apply("q", search.value.trim());
  }, { signal });
  minimum.addEventListener("change", () => setDifficulty(Number(minimum.value), Math.max(Number(minimum.value), Number(maximum.value))), { signal });
  maximum.addEventListener("change", () => setDifficulty(Math.min(Number(maximum.value), Number(minimum.value)), Number(maximum.value)), { signal });
  sort.addEventListener("change", () => apply("sort", sort.value), { signal });
  sourcePicker.addEventListener("toggle", () => {
    if (sourcePicker.open) drawArchiveTopics();
  }, { signal });
  tagSearch.addEventListener("input", () => {
    tagCount = 36;
    drawArchiveTopics();
  }, { signal });
  moreTopics.addEventListener("click", () => {
    tagCount += 36;
    drawArchiveTopics();
  }, { signal });
  addEventListener("scroll", updateBackTop, { passive: true, signal });
  backTop.addEventListener("click", () => {
    pageTitle.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: motion.matches ? "instant" : "smooth" });
  }, { signal });
  page.addEventListener("click", event => {
    if (event.target.closest("[data-added]")) {
      apply("added", filters.get("added") === "1" ? "" : "1");
      return;
    }
    const archiveTopic = event.target.closest("[data-source-tag]");
    if (archiveTopic) {
      const key = archiveTopic.dataset.sourceTag;
      const fromCard = !!archiveTopic.closest(".problem-card");
      if (normalize(filters.get("tag") || "") === key) filters.delete("tag");
      else filters.set("tag", key);
      sourcePicker.open = true;
      updateResults(true);
      if (fromCard) {
        resultTitle.focus({ preventScroll: true });
        resultTitle.scrollIntoView({ block: "start" });
      } else {
        [...sourceChoices.querySelectorAll("button")].find(button => button.dataset.sourceTag === key)?.focus({ preventScroll: true });
      }
      return;
    }
    const stepLevel = event.target.closest("[data-difficulty]");
    if (stepLevel) {
      const level = Number(stepLevel.dataset.difficulty);
      const [min, max] = difficultyRange(filters);
      if (level === min && level === max) setDifficulty(1, 10);
      else setDifficulty(level, level);
      return;
    }
    const science = event.target.closest("[data-science]");
    if (science) {
      const value = science.dataset.science;
      if (value === (filters.get("subject") || "") && !filters.has("topic")) return;
      if (value) filters.set("subject", value);
      else filters.delete("subject");
      filters.delete("topic");
      filters.delete("sub");
      filters.delete("tag");
      topicPicker.open = Boolean(value || filters.get("q"));
      refreshSources();
      updateResults(true);
      return;
    }
    const topic = event.target.closest("[data-topic]");
    if (topic) {
      const { topic: chosen, subtopic: sub } = topic.dataset;
      if (filters.get("topic") === chosen && sub === undefined) filters.delete("topic");
      else filters.set("topic", chosen);
      if (sub) filters.set("sub", sub);
      else filters.delete("sub");
      filters.delete("tag");
      if (search.value) {
        clearTimeout(timer);
        filters.delete("q");
        search.value = "";
      }
      updateResults(true);
      if (sub !== undefined && matchMedia("(max-width: 760px)").matches) {
        resultTitle.focus({ preventScroll: true });
        resultTitle.scrollIntoView({ block: "start" });
      } else {
        const current = [...topicContent.querySelectorAll("[data-topic]")].find(button =>
          button.dataset.topic === chosen && button.dataset.subtopic === sub);
        current?.focus({ preventScroll: true });
      }
      return;
    }
    if (event.target.closest("[data-filters]")) {
      filterPanel.hidden = !filterPanel.hidden;
      filterButton.setAttribute("aria-expanded", String(!filterPanel.hidden));
      return;
    }
    if (event.target.closest("[data-reset]")) {
      clearTimeout(timer);
      for (const key of [...filters.keys()]) filters.delete(key);
      search.value = "";
      sort.value = "easy";
      for (const key of [...extraFields, ...checkFields]) {
        const element = form.elements.namedItem(key);
        if (element.type === "checkbox") element.checked = false;
        else element.value = "";
      }
      refreshSources();
      updateResults(true);
      return;
    }
    const step = event.target.closest("[data-step]");
    if (step) {
      filters.set("page", String(activePage + Number(step.dataset.step)));
      filters.delete("problem");
      writeRoute();
      draw();
      resultTitle.scrollIntoView({ block: "start" });
      return;
    }
    if (event.target.closest("[data-random]") && matches.length) {
      const chosen = matches[Math.floor(Math.random() * matches.length)];
      filters.set("problem", chosen[0]);
      writeRoute();
      draw();
      revealPinned();
      return;
    }
    if (event.target.closest("[data-dismiss-problem]")) {
      filters.delete("problem");
      writeRoute();
      draw();
      random.focus({ preventScroll: true });
    }
  }, { signal });
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    observer?.disconnect();
    cards?.abort();
  }, { once: true });
  drawTopics();
  draw();
  updateBackTop();
  if (filters.has("problem")) requestAnimationFrame(() => {
    if (!signal.aborted) revealPinned();
  });
}


function figureURL(path) {
  if (path.startsWith("demo-")) return new URL("problem-" + path.slice(5) + ".png", demoAssets).href;
  if (path.startsWith("assets/problems/")) return new URL(path.slice(7), demoAssets).href;
  if (path.startsWith("paper/")) return new URL(path, directory).href;
  if (path.startsWith("open/")) return new URL(path.slice(5), openDirectory).href;
  return new URL("images/" + path, directory).href;
}

function figureCaption(image, label) {
  if (image[0] === "generic") return label("originalPages");
  if (image[3] === "page") return `${label("figure")} ${image[0]} · ${label("originalPages")}`;
  return `${label(image[2] ? "page" : "figure")} ${image[0]}`;
}

function figureViewer(page, language, signal) {
  const { label } = language;
  const dialog = document.createElement("dialog");
  dialog.className = "problem-figure-dialog";
  dialog.setAttribute("aria-labelledby", "problem-figure-dialog-title");
  dialog.innerHTML = `<div class="problem-figure-toolbar">
    <strong id="problem-figure-dialog-title"></strong>
    ${action(label("previous"), "", "data-image-step=-1")}
    ${action(label("next"), "", "data-image-step=1")}
    ${action(label("nativeSize"), "", "data-image-zoom aria-pressed=false")}
    ${action(label("close"), "close", "data-image-close")}
  </div><div class="problem-figure-canvas"><img alt=""></div>`;
  page.append(dialog);
  let images = [];
  let index = 0;
  let opener;
  const previous = dialog.querySelector("[data-image-step='-1']");
  const next = dialog.querySelector("[data-image-step='1']");
  const image = dialog.querySelector("img");
  const heading = dialog.querySelector("strong");
  const close = dialog.querySelector("[data-image-close]");
  const zoom = dialog.querySelector("[data-image-zoom]");
  const canvas = dialog.querySelector(".problem-figure-canvas");
  function setZoom(active) {
    canvas.toggleAttribute("data-enlarged", active);
    zoom.setAttribute("aria-pressed", String(active));
    zoom.textContent = label(active ? "fit" : "nativeSize");
    canvas.scrollTo(0, 0);
  }
  const update = () => {
    const current = images[index];
    const text = figureCaption(current, label);
    heading.textContent = images.length > 1 ? `${text} · ${index + 1}/${images.length}` : text;
    image.src = figureURL(current[1]);
    image.alt = text;
    setZoom(false);
    previous.hidden = next.hidden = images.length < 2;
    previous.disabled = index === 0;
    next.disabled = index === images.length - 1;
  };
  previous.addEventListener("click", () => { index--; update(); }, { signal });
  next.addEventListener("click", () => { index++; update(); }, { signal });
  zoom.addEventListener("click", () => setZoom(!canvas.hasAttribute("data-enlarged")), { signal });
  close.addEventListener("click", () => dialog.close(), { signal });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  }, { signal });
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" && !previous.disabled) previous.click();
    if (event.key === "ArrowRight" && !next.disabled) next.click();
  }, { signal });
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }), { signal });
  signal.addEventListener("abort", () => { if (dialog.open) dialog.close(); }, { once: true });
  return (items, at, button) => {
    opener = button;
    images = items;
    index = at;
    update();
    if (!dialog.open) dialog.showModal();
    close.focus();
  };
}

function figureGallery(host, images, language, open, signal, options = {}) {
  const { label } = language;
  const source = sourceLink(options.source);
  if (!images.length && !source) return undefined;
  function display(target) {
    const grid = document.createElement("div");
    grid.className = "problem-gallery";
    grid.toggleAttribute("data-compact", Boolean(options.compact));
    grid.innerHTML = images.map((image, index) => {
      const caption = esc(figureCaption(image, language.label));
      return `<figure><button class="problem-image" type="button" data-picture="${index}" aria-label="${caption}">
        <img src="${esc(figureURL(image[1]))}" alt="${caption}" loading="lazy" decoding="async">
        </button><figcaption>${caption}</figcaption></figure>`;
    }).join("");
    for (const button of grid.querySelectorAll("button")) {
      button.addEventListener("click", () => open(images, Number(button.dataset.picture), button), { signal });
    }
    target.append(grid);
  }
  if (images.length && options.inline === false) {
    const details = document.createElement("details");
    details.className = "problem-figure-details";
    const summary = document.createElement("summary");
    summary.textContent = language.label(options.label || "originalFigures");
    details.append(summary);
    details.addEventListener("toggle", () => {
      if (details.open && !details.querySelector(".problem-gallery")) display(details);
    }, { signal });
    host.append(details);
  } else if (images.length) {
    display(host);
  }
  return (number, reference) => {
    const index = images.findIndex(image => String(image[0]).toLowerCase().replace(/\s+/g, "") === number && (!reference || !image[2]));
    if (index < 0) {
      if (number === "generic") return undefined;
      if (options.sourceMissing && reference) {
        const missing = document.createElement("span");
        missing.className = "problem-figure-unavailable";
        missing.textContent = reference;
        missing.title = label("figureMissingAtSource");
        missing.setAttribute("aria-label", `${reference}. ${label("figureMissingAtSource")}`);
        return missing;
      }
      if (reference && options.fallbackGallery && images.length) {
        const button = document.createElement("button");
        button.className = "problem-figure-reference";
        button.type = "button";
        button.textContent = reference;
        button.title = label("viewFigures");
        button.addEventListener("click", () => open(images, 0, button), { signal });
        return button;
      }
      if (!reference || !source) return undefined;
      const link = document.createElement("a");
      link.href = source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "problem-figure-source";
      link.textContent = reference;
      link.title = label("viewFigures");
      return link;
    }
    const button = document.createElement("button");
    button.className = "problem-figure-reference";
    button.type = "button";
    button.textContent = reference || figureCaption(images[index], label);
    button.addEventListener("click", () => open(images, index, button), { signal });
    return button;
  };
}

function sourceLink(value) {
  try {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol)) return url.href;
  } catch { /* Some workbook entries only name a local source. */ }
}

function originalFigures(data, grade, repairs = []) {
  const figures = data.figures ?? [];
  const restored = grade ? [2, 3].filter(number => !figures.some(figure => !figure[2] && figure[0] === number))
    .map(number => [number, `assets/problems/belpho-2026/${grade}-1-${number}.png`, 0]) : [];
  const all = [...figures, ...restored];
  for (const repair of repairs) {
    if (!all.some(image => !image[2] && image[0] === repair[0])) all.push(repair);
  }
  return all.sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true }));
}

function proseSection(target, text, sourceLanguage, language, signal, link) {
  text = text?.trim();
  if (!text) return;
  const { label, locale } = language;
  const article = document.createElement("div");
  article.className = "problem-prose";
  if (sourceLanguage) article.lang = sourceLanguage;
  const canTranslate = (sourceLanguage || "") !== (locale === "zh-Hans" ? "zh" : locale);
  const toolbar = document.createElement("div");
  toolbar.className = "problem-translation";
  const status = document.createElement("span");
  status.role = "status";
  const fallback = document.createElement("div");
  fallback.className = "problem-translation-links";
  const controls = document.createDocumentFragment();
  if (canTranslate) {
    toolbar.innerHTML = action(label("translate"), "globe");
    const button = toolbar.querySelector("button");
    toolbar.append(status);
    let translated;
    let active = false;
    button.addEventListener("click", async () => {
      button.disabled = true;
      fallback.replaceChildren();
      try {
        if (!translated) {
          status.textContent = label("translating");
          translated = await translateProblem(text, sourceLanguage, locale);
        }
        if (signal.aborted) return;
        active = !active;
        article.lang = active ? locale : sourceLanguage || "";
        renderProblemText(article, active ? translated : text, link);
        status.textContent = active ? label("translated") : "";
        button.lastChild.textContent = label(active ? "original" : "translate");
      } catch {
        if (signal.aborted) return;
        status.textContent = "";
        const links = translationLinks(text, locale);
        fallback.innerHTML = links.map((href, index) =>
          external(href, label("translationFallback") + (links.length > 1 ? ` ${index + 1}/${links.length}` : ""))).join("");
      } finally {
        button.disabled = false;
      }
    }, { signal });
    controls.append(toolbar, fallback);
  }
  target.prepend(controls, article);
  renderProblemText(article, text, link);
}

function reveal(page, key, language, signal, render) {
  const { label } = language;
  const button = page.querySelector(`[data-reveal="${key}"]`);
  const target = page.querySelector(`[data-reveal-content="${key}"]`);
  let loaded = false;
  button.addEventListener("click", async () => {
    const open = target.hidden;
    target.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.lastChild.textContent = label(open ? "hide" + key : "reveal" + key);
    if (!open || loaded) return;
    loaded = true;
    target.textContent = label("loading");
    try {
      await render(target);
    } catch {
      if (signal.aborted) return;
      target.textContent = label("failed");
      loaded = false;
    }
  }, { signal });
}

function sourcePreview(host, edition, label, signal) {
  const book = edition.format === "pdf";
  const title = label(book ? "readOriginal" : "sourceMaterials");
  const details = document.createElement("details");
  details.className = "problem-source-preview";
  details.innerHTML = `<summary>${icon(book ? "catalog" : "external")}${esc(title)}</summary>
    ${book ? "" : `<p>${esc(label("sourceSolutions"))}</p>`}
    <div data-source-frame></div>${external(edition.href, label("viewSource"))}`;
  details.addEventListener("toggle", () => {
    if (!details.open || details.querySelector("iframe")) return;
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.referrerPolicy = "no-referrer";
    if (!book) frame.sandbox = "allow-scripts allow-same-origin";
    frame.src = edition.href;
    details.querySelector("[data-source-frame]").append(frame);
  }, { signal });
  host.append(details);
}

async function fillCard(card, bank, row, language, signal, open) {
  const { label, locale } = language;
  const [id, , topic, sub, , , , , , problem, , , sourceIndex] = row;
  const body = card.querySelector("[data-card-body]");
  let data;
  let pageImages = [];
  let repairs = [];
  try {
    data = await detail(bank, id, language, false);
    if (!data) throw new Error("Problem record is missing");
    repairs = (await repairedFigures())[id] || [];
    if (!data.text && !signal.aborted) pageImages = (await archivedPages())[id] || [];
  } catch (error) {
    if (signal.aborted) return;
    body.removeAttribute("aria-busy");
    body.innerHTML = `<p class="problem-card-loading" role="status">${esc(label("failed"))}</p>${action(label("retry"), "")}`;
    body.querySelector("button").addEventListener("click", () => {
      body.setAttribute("aria-busy", "true");
      body.textContent = label("loading");
      fillCard(card, bank, row, language, signal, open);
    }, { once: true, signal });
    return;
  }
  if (signal.aborted) return;
  body.removeAttribute("aria-busy");
  const sourceLanguages = originalLanguages(bank.languages[sourceIndex]);
  const edition = sourceEdition(data.source, problem);
  const sourceLanguage = bank.demo ? (locale === "zh-Hans" ? "zh" : locale) : sourceLanguages[0] || edition?.language;
  if (!sourceLanguages.length && edition?.language && !bank.demo) {
    const item = document.createElement("div");
    item.dataset.problemMeta = "originalLanguage";
    const heading = document.createElement("dt");
    const value = document.createElement("dd");
    heading.textContent = label("originalLanguage");
    value.textContent = languageLabel(edition.language, locale);
    item.append(heading, value);
    card.querySelector(".problem-card-meta").append(item);
  }
  const facts = [
    ["sourceLevel", `${language.number.format(row[1])}/5`],
    ["source", data.sourceName || data.file],
  ];
  const sourceTags = bank.sourceTopics[row[13]];
  const disclosure = (key, name, symbol) => {
    const panel = `problem-${id}-${key}`;
    return action(label(name), symbol, `aria-expanded="false" aria-controls="${esc(panel)}" data-reveal="${key}"`);
  };
  body.innerHTML = `<div data-statement></div>
    ${data.figureSource ? external(data.figureSource, label("viewFigures")) : ""}
    ${data.sharedPages?.length ? `<details class="problem-shared"><summary>${esc(label("shared"))}</summary><div data-shared-pages></div></details>` : ""}
    <div class="problem-card-tools">
      ${disclosure("Hint", "revealHint", "info")}
      ${disclosure("Solution", "revealSolution", "formula")}
      ${action("", "bookmark", "data-practice=saved")}
      ${action("", "", "data-practice=solved")}
    </div>
    ${["Hint", "Solution"].map(key => `<div class="problem-reveal-content" id="problem-${esc(id)}-${key}" data-reveal-content="${key}" hidden></div>`).join("")}
    <footer class="problem-card-footer">
      ${sourceTags.length ? `<div class="problem-card-tags" role="group" aria-label="${esc(label("sourceTopics"))}">
        ${sourceTags.map(tag => `<button class="problem-subtopic" type="button" data-source-tag="${esc(tag)}">${esc(sourceTopicName(bank, tag, language))}</button>`).join("")}</div>` : ""}
      <details class="problem-facts">
        <summary>${esc(label("problemInfo"))}</summary>
        <dl>${facts.filter(([, value]) => value).map(([key, value]) =>
          `<div><dt>${esc(label(key))}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
        ${data.file && data.sourceName !== data.file ? `<p>${esc(data.file)}</p>` : ""}
        ${data.licenseLink && data.license ? external(data.licenseLink, data.license) : ""}
      </details>
      ${external(data.source, label("viewSource"))}
    </footer>`;
  const statement = body.querySelector("[data-statement]");
  const inlineFigures = bank.difficulties.get(id) >= 8;
  const restoredGrade = recoveredFigures[id];
  const gallery = restoredGrade ? document.createElement("div") : statement;
  const statementFigures = figureGallery(gallery, originalFigures(data, restoredGrade, repairs), language, open, signal, {
    inline: Boolean(restoredGrade) || (inlineFigures && !repairs.some(image => image[3] === "page")), compact: Boolean(restoredGrade),
    fallbackGallery: /^(?:https:\/\/huggingface\.co\/datasets\/physelite\/PhysElite\/|https:\/\/mathnet\.mit\.edu\/)/iu.test(data.source ?? ""),
    sourceMissing: /^https:\/\/huggingface\.co\/datasets\/physelite\/PhysElite\//iu.test(data.source ?? "")
      && !data.figures?.length && !repairs.length,
    source: data.figureSource || edition?.href || data.source,
  });
  if (data.text) {
    proseSection(statement, data.text, sourceLanguage, language, signal, statementFigures);
    if (gallery !== statement) statement.append(gallery);
  } else if (pageImages.length) {
    const note = document.createElement("h4");
    note.className = "problem-original-pages-title";
    note.textContent = label("originalPages");
    statement.classList.add("problem-original-pages");
    if (inlineFigures) statement.append(note);
    figureGallery(statement, pageImages, language, open, signal, { inline: inlineFigures, label: "readOriginal" });
  } else if (edition && edition.format !== "link") {
    sourcePreview(statement, edition, label, signal);
  } else {
    const note = document.createElement("p");
    note.className = "problem-card-loading";
    note.textContent = label("outside");
    statement.prepend(note);
    if (edition) statement.insertAdjacentHTML("beforeend", external(edition.href, label("viewSource")));
  }
  if (data.sharedPages?.length) {
    const container = body.querySelector(".problem-shared");
    container.addEventListener("toggle", () => {
      const host = container.querySelector("[data-shared-pages]");
      if (container.open && !host.childElementCount) figureGallery(host, data.sharedPages, language, open, signal);
    }, { signal });
  }

  for (const button of body.querySelectorAll("[data-practice]")) {
    const key = button.dataset.practice;
    const bookmark = key === "saved";
    button.innerHTML = icon(bookmark ? "bookmark" : "reading-read") + "<span></span>";
    const text = button.lastElementChild;
    const update = () => {
      const active = practice[key].has(id);
      button.setAttribute("aria-pressed", String(active));
      text.textContent = label(bookmark ? active ? "unsave" : "save" : active ? "unmark" : "mark");
    };
    update();
    button.addEventListener("click", () => {
      changePractice(key, id);
      update();
    }, { signal });
  }
  reveal(body, "Hint", language, signal, target => {
    target.replaceChildren();
    if (data.hint) {
      proseSection(target, data.hint, sourceLanguage, language, signal);
    } else {
      target.innerHTML = `<h4>${esc(label("approach"))}</h4><p>${esc(language.hint(topic, sub))}</p>`;
    }
  });
  reveal(body, "Solution", language, signal, async target => {
    const solution = row[11] & (2 | 16) ? await detail(bank, id, language, true) : null;
    if (signal.aborted) return;
    target.replaceChildren();
    if (solution) {
      const host = document.createElement("div");
      target.append(host);
      const link = figureGallery(host, solution.figures ?? [], language, open, signal, { inline: inlineFigures });
      if (solution.text) proseSection(host, solution.text, sourceLanguage, language, signal, link);
      if (solution.answer) {
        const answer = document.createElement("div");
        answer.className = "problem-answer";
        answer.innerHTML = `<h4>${esc(label("answer"))}</h4><div></div>`;
        target.append(answer);
        proseSection(answer.lastElementChild, solution.answer, sourceLanguage, language, signal, link);
      }
    }
    if (data.solutionSource) target.insertAdjacentHTML("beforeend", external(data.solutionSource, label("viewSolution")));
    if (!solution && !data.solutionSource) target.textContent = label("noSolution");
  });
}


export function renderProblems(main, id, params) {
  practice ??= readPractice();
  const route = new AbortController();
  let view;
  const filters = new URLSearchParams(params);
  if (id) filters.set("problem", id);
  if (filters.get("collection") === "open") filters.delete("page");
  filters.delete("collection");
  if (filters.has("level")) {
    const original = Number(filters.get("level"));
    if (!filters.has("min") && !filters.has("max") && [1, 2, 3, 4, 5].includes(original)) {
      if (original > 1) filters.set("min", String(original * 2 - 1));
      if (original < 5) filters.set("max", String(original * 2));
    }
    filters.delete("level");
  }
  if (id || params.has("level") || params.has("collection")) history.replaceState(history.state, "", linkTo(filters));
  const page = document.createElement("div");
  page.className = "problems-page";
  page.setAttribute("data-original-language", "");
  page.setAttribute("translate", "no");
  main.replaceChildren(page);

  async function render() {
    view?.abort();
    view = new AbortController();
    const { signal } = view;
    const language = context(document.documentElement.lang || "en");
    const { label } = language;
    page.lang = language.locale;
    page.innerHTML = `<h1>${esc(label("problems"))}</h1><p role="status">${esc(label("loading"))}</p>`;
    try {
      const [bank, tagLabels] = await Promise.all([loadCatalog(), loadProblemTags(language.locale)]);
      if (signal.aborted) return;
      listView(page, bank, filters, { ...language, tagLabels }, signal);
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      page.innerHTML = `<h1>${esc(label("problems"))}</h1><p role="alert">${esc(label("failed"))}</p>${action(label("retry"), "")}`;
      page.querySelector("button").addEventListener("click", render, { once: true, signal });
    }
  }

  document.addEventListener("interfacechange", render, { signal: route.signal });
  render();
  return () => {
    route.abort();
    view?.abort();
  };
}
