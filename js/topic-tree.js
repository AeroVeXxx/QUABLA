import { featuredTopicTags, tagsForArticle, topicTags } from "../content/topic-tags.js";
import { areas, articles, byDiscipline, disciplines } from "./data.js";
import { footer } from "./home.js";
import { getInterfaceLanguage, translateText } from "./interface-language.js";
import { catalog } from "./pages.js";
import { readingControls } from "./reading-status.js";
import { normalize } from "./search.js";
import { $, $$, articleLink, escape, icon } from "./ui.js";

const sections = areas.filter(area => area.topicGroups.length);
const totals = { topics: sections.reduce((sum, area) => sum + area.topicGroups.length, 0), articles: articles.length };
const pluralRules = new Intl.PluralRules("uk");
const plural = (count, forms) => `${count} ${forms[pluralRules.select(count)]}`;
const counts = ({ topics, articles }) => plural(topics, { one: "тема", few: "теми", many: "тем", other: "тем" })
  + " · " + plural(articles, { one: "стаття", few: "статті", many: "статей", other: "статей" });
const words = value => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];
const searchable = value => words(value).join(" ");
const labelsFor = values => values.flatMap(value => [value, translateText(value)]);
const allTagIds = Object.keys(topicTags);
const tagSearch = Object.fromEntries(allTagIds.map(id => [id, searchable(topicTags[id].search)]));
const sectionLink = area => `#/discipline/${area.discipline}?section=${encodeURIComponent(area.title)}`;

function indexSections() {
  return sections.map(area => {
    const field = byDiscipline[area.discipline];
    const scope = labelsFor([field.title, area.title]);
    const topics = area.topicGroups.map(topic => {
      const topicNames = labelsFor([topic.title]);
      const entries = topic.articles.map(article => {
        const tags = tagsForArticle(article);
        const text = searchable([...scope, ...topicNames, ...labelsFor([article.title, ...article.keywords]),
          ...Array.from(tags, id => tagSearch[id])].join(" "));
        return { article, tags, text };
      });
      return { topic, entries };
    });
    return { area, topics };
  });
}

export function renderExplorer(main, params) {
  const articleSearch = params.get("view") === "articles" && (params.has("q") || params.has("search"));
  main.innerHTML = `
    <div class="page knowledge-page">
      <header class="knowledge-header">
        <div>
          <h1>${articleSearch ? "Пошук статей" : "Дерево знань"}</h1>
          <p class="knowledge-count" aria-live="polite">${counts(totals)}</p>
        </div>
        ${articleSearch ? `<a class="btn small" href="#/map">${icon("map")}До карти</a>`
          : '<button type="button" class="btn small knowledge-toggle" aria-controls="knowledge-diagram"></button>'}
      </header>
      <div class="knowledge-body"></div>
      ${footer()}
    </div>`;
  const body = $(".knowledge-body", main);
  if (articleSearch) {
    const cleanup = catalog(body, null, params, { embedded: true });
    $("#catalog-query", body)?.focus({ preventScroll: true });
    return cleanup;
  }
  return mountTree(body, params, $(".knowledge-count", main), $(".knowledge-toggle", main));
}

function mountTree(body, params, counter, toggle) {
  const controller = new AbortController();
  const { signal } = controller;
  const science = params.get("discipline");
  let discipline = Object.hasOwn(byDiscipline, science) ? science : "";
  const selectedTags = new Set(params.getAll("tag").filter(id => Object.hasOwn(topicTags, id)));
  const manuallyOpened = new Set();
  const manuallyClosed = new Set();
  let index = indexSections();
  let matchedAreas = new Map();
  let matchedTopics = new Map();
  let tagCounts = new Map();
  let expanded = params.get("view") === "articles";
  let queryTimer;
  let fillFrame = 0;
  let pendingTopics = new Set();

  body.innerHTML = `
    <div class="knowledge-tools">
      <div class="knowledge-filters" role="group" aria-label="Фільтр дисциплін">
        <button type="button" class="btn small" data-science="">Усі дисципліни</button>
        ${disciplines.map(({ id, title }) => `<button type="button" class="btn small"
          data-science="${id}" data-d="${id}"><i aria-hidden="true"></i>${escape(title)}</button>`).join("")}
      </div>
      <div class="knowledge-actions">
        <label class="knowledge-search">${icon("search")}
          <input type="search" aria-label="Пошук у дереві" placeholder="Знайти тему або тег">
        </label>
        <a class="knowledge-map-link" href="#/map">${icon("map")}Карта знань</a>
      </div>
    </div>
    <section class="knowledge-tags" aria-labelledby="knowledge-tag-heading">
      <div class="knowledge-tag-heading">
        <div><h2 id="knowledge-tag-heading">${icon("filter")}Теги</h2>
          <p>Теми відповідають усім вибраним тегам.</p></div>
        <div class="knowledge-tag-actions">
          <button type="button" class="btn small" data-clear-tags hidden>Скинути теги</button>
          <button type="button" class="btn small knowledge-tag-toggle" data-open-tags
            aria-controls="knowledge-tag-panel" aria-expanded="false">Усі теги${icon("chevron")}</button>
        </div>
      </div>
      <div class="knowledge-tag-list" data-featured-tags></div>
      <div id="knowledge-tag-panel" class="knowledge-tag-panel" hidden>
        <label class="knowledge-search">${icon("search")}
          <input type="search" aria-label="Пошук тегів" placeholder="Знайти тег">
        </label>
        <div class="knowledge-tag-list" data-browse-tags></div>
        <p class="knowledge-tag-empty" hidden>Тегів не знайдено.</p>
      </div>
    </section>
    <div id="knowledge-diagram" class="knowledge-diagram"></div>`;
  const diagram = $("#knowledge-diagram", body);
  const search = $(".knowledge-actions input", body);
  const tagPanel = $("#knowledge-tag-panel", body);
  const tagSearchInput = $("input", tagPanel);
  const featured = $("[data-featured-tags]", body);
  const allTags = $("[data-browse-tags]", body);
  const clearTags = $("[data-clear-tags]", body);
  const scienceButtons = $$("[data-science]", body);
  search.value = params.get("q") ?? params.get("search") ?? "";

  function updateUrl() {
    const parts = new URLSearchParams({ view: "tree" });
    if (discipline) parts.set("discipline", discipline);
    if (search.value.trim()) parts.set("q", search.value.trim());
    for (const id of selectedTags) parts.append("tag", id);
    history.replaceState(history.state, "", `#/map?${parts}`);
  }

  function updateToggle() {
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.innerHTML = expanded ? `${icon("minus")}Згорнути все` : `${icon("plus")}Усі статті`;
  }

  function tagsMarkup(ids, showCount = true) {
    return ids.map(id => {
      const pressed = selectedTags.has(id);
      const count = tagCounts.get(id) ?? 0;
      return `<button class="knowledge-tag" type="button" data-tree-tag="${id}" aria-pressed="${pressed}"
        ${!pressed && !count ? 'aria-disabled="true"' : ""}>
        <span>${escape(topicTags[id].label)}</span>${showCount ? `<span class="knowledge-tag-count">${count}</span>` : ""}
      </button>`;
    }).join("");
  }

  function refreshTagPanel() {
    if (tagPanel.hidden) return;
    const tokens = words(tagSearchInput.value);
    const locale = getInterfaceLanguage();
    const visible = allTagIds.filter(id => tokens.every(token => tagSearch[id].includes(token)));
    visible.sort((a, b) => translateText(topicTags[a].label).localeCompare(translateText(topicTags[b].label), locale));
    allTags.innerHTML = tagsMarkup(visible);
    $(".knowledge-tag-empty", tagPanel).hidden = visible.length > 0;
  }

  function refresh() {
    cancelAnimationFrame(fillFrame);
    fillFrame = 0;
    pendingTopics.clear();
    const tokens = words(search.value);
    const chosen = [...selectedTags];
    const filtering = tokens.length > 0 || selectedTags.size > 0;
    matchedAreas = new Map();
    matchedTopics = new Map();
    tagCounts = new Map();
    let articlesFound = 0;
    for (const { area, topics } of index) {
      if (discipline && area.discipline !== discipline) continue;
      const topicMatches = [];
      for (const { topic, entries } of topics) {
        const matchingEntries = entries.filter(({ tags, text }) =>
          chosen.every(id => tags.has(id)) && tokens.every(token => text.includes(token)));
        if (!matchingEntries.length) continue;
        const tags = new Set(matchingEntries.flatMap(entry => [...entry.tags]));
        for (const id of tags) tagCounts.set(id, (tagCounts.get(id) ?? 0) + 1);
        articlesFound += matchingEntries.length;
        const group = { topic, entries: matchingEntries, tags };
        topicMatches.push(group);
        matchedTopics.set(topic.id, group);
      }
      if (topicMatches.length) matchedAreas.set(area.id, { area, topics: topicMatches });
    }
    const lanes = disciplines.map(({ id, title }) => {
      const visible = [...matchedAreas.values()].filter(({ area }) => area.discipline === id);
      if (!visible.length) return "";
      const branches = visible.map(({ area, topics }) => {
        const open = !manuallyClosed.has(area.id) && (expanded || filtering || manuallyOpened.has(area.id));
        return branchMarkup(area.id, area.title, topics.length, "Тем", "area", open);
      }).join("");
      return `<li class="knowledge-lane" data-d="${id}"><section>
        <h2 class="knowledge-science"><i aria-hidden="true"></i>${escape(title)}</h2>
        <ul class="knowledge-areas">${branches}</ul>
      </section></li>`;
    }).filter(Boolean);
    counter.textContent = counts({ topics: matchedTopics.size, articles: articlesFound });
    diagram.dataset.lanes = lanes.length;
    diagram.innerHTML = lanes.length
      ? `<div class="knowledge-root">${icon("tree")}<span>Галузі знань</span></div><ul class="knowledge-lanes">${lanes.join("")}</ul>`
      : '<p class="empty">За цим запитом тем і статей не знайдено.</p>';
    for (const branch of $$("details[data-kind=area][open]", diagram)) fillBranch(branch);
    for (const button of scienceButtons) button.setAttribute("aria-pressed", String(button.dataset.science === discipline));
    clearTags.hidden = selectedTags.size === 0;
    featured.innerHTML = tagsMarkup([...new Set([...featuredTopicTags, ...selectedTags])]);
    refreshTagPanel();
    updateToggle();
  }

  function fillBranch(branch) {
    const target = branch.lastElementChild;
    if (target.dataset.loaded !== undefined) return;
    const id = branch.dataset.branch;
    target.dataset.loaded = "";
    if (branch.dataset.kind === "area") {
      const { area, topics } = matchedAreas.get(id);
      target.innerHTML = `<ul class="knowledge-topics">${topics.map(({ topic, entries }) => {
        const open = !manuallyClosed.has(topic.id) && (expanded || manuallyOpened.has(topic.id));
        return branchMarkup(topic.id, topic.title, entries.length, "Статей", "topic", open);
      }).join("")}</ul><a class="knowledge-more" href="${escape(sectionLink(area))}">Розділ у каталозі${icon("up")}</a>`;
      if (expanded) {
        for (const topic of $$("details[open]", target)) pendingTopics.add(topic);
        if (pendingTopics.size && !fillFrame) fillFrame = requestAnimationFrame(fillPendingTopics);
      } else {
        for (const topic of $$("details[open]", target)) fillBranch(topic);
      }
    } else {
      const { entries, tags } = matchedTopics.get(id);
      const leaves = entries.map(({ article }) => `<li class="knowledge-leaf">
        <a href="${articleLink(article.id)}"><span>${escape(article.title)}</span>${icon("arrow")}</a>
        ${readingControls(article, true)}
      </li>`).join("");
      target.innerHTML = `<ul class="knowledge-leaves">${leaves}</ul>
        <div class="knowledge-topic-tags" role="group" aria-label="Теги теми">${tagsMarkup([...tags], false)}</div>
        <a class="knowledge-more" href="#/map?focus=${encodeURIComponent(id)}">Тема на карті${icon("up")}</a>`;
    }
  }

  function fillPendingTopics() {
    const deadline = performance.now() + 6;
    for (const branch of pendingTopics) {
      pendingTopics.delete(branch);
      if (branch.open && branch.isConnected) fillBranch(branch);
      if (performance.now() >= deadline) break;
    }
    fillFrame = pendingTopics.size ? requestAnimationFrame(fillPendingTopics) : 0;
  }

  function applyFilters() {
    clearTimeout(queryTimer);
    manuallyClosed.clear();
    updateUrl();
    refresh();
  }

  const hoveredRow = event => {
    const row = event.target.closest("[data-branch]>summary");
    return row && !row.contains(event.relatedTarget) ? row : null;
  };
  diagram.addEventListener("pointerover", event => {
    const row = hoveredRow(event);
    if (!row || event.pointerType === "touch") return;
    const { left, width } = row.getBoundingClientRect();
    if (!width) return;
    row.style.setProperty("--tree-origin", `${Math.max(0, Math.min(100, 100 * (event.clientX - left) / width))}%`);
    row.setAttribute("data-revealing", "");
  }, { signal });
  diagram.addEventListener("pointerout", event => hoveredRow(event)?.removeAttribute("data-revealing"), { signal });
  diagram.addEventListener("toggle", event => {
    const branch = event.target;
    if (branch.open && branch.hasAttribute("data-branch") && !pendingTopics.has(branch)) fillBranch(branch);
  }, { capture: true, signal });
  body.addEventListener("click", event => {
    const summary = event.target.closest("[data-branch]>summary");
    if (summary) {
      const branch = summary.parentElement;
      const id = branch.dataset.branch;
      branch.setAttribute("data-branch-motion", "");
      if (branch.open) {
        manuallyOpened.delete(id);
        manuallyClosed.add(id);
      } else {
        manuallyOpened.add(id);
        manuallyClosed.delete(id);
        fillBranch(branch);
      }
      return;
    }
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-science")) {
      discipline = button.dataset.science;
      applyFilters();
    } else if (button.hasAttribute("data-open-tags")) {
      tagPanel.hidden = !tagPanel.hidden;
      button.setAttribute("aria-expanded", String(!tagPanel.hidden));
      if (!tagPanel.hidden) {
        refreshTagPanel();
        tagSearchInput.focus({ preventScroll: true });
      }
    } else if (button.hasAttribute("data-clear-tags")) {
      selectedTags.clear();
      applyFilters();
      $("[data-open-tags]", body).focus({ preventScroll: true });
    } else if (button.dataset.treeTag && button.getAttribute("aria-disabled") !== "true") {
      const id = button.dataset.treeTag;
      const inPanel = tagPanel.contains(button);
      if (!selectedTags.delete(id)) selectedTags.add(id);
      applyFilters();
      const replacement = $(`[data-tree-tag="${id}"]`, inPanel ? allTags : featured);
      (replacement ?? $("[data-open-tags]", body)).focus({ preventScroll: true });
    }
  }, { signal });
  search.addEventListener("input", () => {
    clearTimeout(queryTimer);
    queryTimer = setTimeout(applyFilters, 85);
  }, { signal });
  tagSearchInput.addEventListener("input", refreshTagPanel, { signal });
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    manuallyOpened.clear();
    manuallyClosed.clear();
    if (!expanded) for (const { area } of index) manuallyClosed.add(area.id);
    refresh();
  }, { signal });
  document.addEventListener("interfacechange", () => {
    index = indexSections();
    refresh();
  }, { signal });
  refresh();
  return () => {
    clearTimeout(queryTimer);
    cancelAnimationFrame(fillFrame);
    controller.abort();
  };
}

function branchMarkup(id, title, count, label, kind, open) {
  return `<li><details class="knowledge-${kind}" data-branch="${escape(id)}" data-kind="${kind}"${open ? " open" : ""}>
    <summary>${icon("chevron")}<span>${escape(title)}</span>
      <span class="knowledge-number" aria-label="${label}: ${count}">${count}</span>
    </summary><div class="knowledge-reveal"></div>
  </details></li>`;
}
