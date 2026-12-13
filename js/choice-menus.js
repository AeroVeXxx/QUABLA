import { getInterfaceLanguage, translateText } from "./interface-language.js";
import { icon } from "./ui.js";

const mobileMenu = matchMedia("(max-width: 620px), (max-width: 960px) and (pointer: coarse)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const searchThreshold = 15;
const gap = 8;

function fieldText(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches("select, .choice-field")) return "";
  return Array.from(node.childNodes, fieldText).join(" ");
}

function fieldName(select) {
  const references = select.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
  const label = references.map(id => document.getElementById(id)).filter(Boolean).map(fieldText).join(" ").trim();
  return label || select.getAttribute("aria-label") || Array.from(select.labels ?? [], fieldText).join(" ").trim()
    || select.getAttribute("title") || translateText("Параметри");
}

function refreshField({ select, trigger }) {
  const name = fieldName(select);
  const value = select.selectedOptions[0]?.label;
  const spoken = value && value !== name ? `${name} · ${value}` : name;
  if (trigger.getAttribute("aria-label") !== spoken) trigger.setAttribute("aria-label", spoken);
  const disabled = select.matches(":disabled");
  if (trigger.disabled !== disabled) trigger.disabled = disabled;
}

function searchable(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase(getInterfaceLanguage());
}

function entryFor(option, index) {
  const row = document.createElement("li");
  row.id = `choice-option-${index}`;
  row.dataset.choiceIndex = index;
  row.setAttribute("role", "option");
  row.setAttribute("aria-selected", String(option.selected));
  const disabled = option.disabled || option.parentElement.matches("optgroup:disabled");
  if (disabled) row.setAttribute("aria-disabled", "true");
  if (option.dataset.choiceIcon) row.insertAdjacentHTML("afterbegin", icon(option.dataset.choiceIcon));
  const text = document.createElement("span");
  text.textContent = option.label;
  row.append(text);
  return { option, row, disabled, search: searchable(option.label) };
}

function viewport() {
  const view = window.visualViewport;
  return {
    left: view?.offsetLeft ?? 0,
    top: view?.offsetTop ?? 0,
    width: view?.width ?? document.documentElement.clientWidth,
    height: view?.height ?? innerHeight,
  };
}

function positionMenu(dialog, trigger, count) {
  const area = viewport();
  const anchor = trigger.getBoundingClientRect();
  const bottom = area.top + area.height;
  const sheet = mobileMenu.matches;
  const margin = sheet ? 10 : 12;
  const roomAbove = anchor.top - area.top - gap - margin;
  const roomBelow = bottom - anchor.bottom - gap - margin;
  const idealHeight = Math.min(380, 16 + count * 43 + (count >= searchThreshold ? 54 : 0));
  const above = !sheet && roomBelow < idealHeight && roomAbove > roomBelow;
  const width = Math.max(0, Math.min(sheet ? 460 : Math.max(224, anchor.width), area.width - 2 * margin));
  const left = sheet ? area.left + (area.width - width) / 2
    : Math.max(area.left + margin, Math.min(anchor.left, area.left + area.width - width - margin));
  const freeSpace = above ? roomAbove : roomBelow;
  const edge = above ? Math.max(margin, innerHeight - anchor.top + gap)
    : Math.min(anchor.bottom + gap, bottom - Math.min(154, area.height - 2 * margin));
  dialog.toggleAttribute("data-sheet", sheet);
  dialog.toggleAttribute("data-above", above);
  dialog.style.setProperty("--choice-x", `${Math.round(left)}px`);
  dialog.style.setProperty("--choice-y", `${Math.round(sheet ? Math.max(8, innerHeight - bottom + 8) : edge)}px`);
  dialog.style.setProperty("--choice-width", `${Math.round(width)}px`);
  dialog.style.setProperty("--choice-height", `${Math.max(0, Math.round(sheet ? Math.min(area.height - 22, area.height * .79)
    : Math.min(405, Math.max(Math.min(154, area.height - 2 * margin), freeSpace))))}px`);
}

function installChoiceMenus() {
  if (typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function") return;

  const dialog = document.createElement("dialog");
  dialog.id = "choice-menu";
  dialog.className = "choice-menu";
  dialog.setAttribute("data-original-language", "");
  dialog.setAttribute("aria-labelledby", "choice-menu-title");
  dialog.innerHTML = `
    <header class="choice-menu-head"><h2 id="choice-menu-title"></h2>
      <button type="button" class="choice-dismiss">${icon("close")}</button>
    </header>
    <div class="choice-search" hidden>${icon("search")}<input type="search" autocomplete="off" spellcheck="false" aria-controls="choice-values"></div>
    <ul id="choice-values" class="choice-values" role="listbox" aria-labelledby="choice-menu-title" tabindex="0" autofocus></ul>
    <p class="choice-empty" role="status" hidden></p>`;
  document.body.append(dialog);

  const title = dialog.querySelector("h2");
  const dismiss = dialog.querySelector(".choice-dismiss");
  const list = dialog.querySelector(".choice-values");
  const empty = dialog.querySelector(".choice-empty");
  const searchBox = dialog.querySelector(".choice-search");
  const search = searchBox.querySelector("input");
  const fields = new WeakMap();
  let open = null;
  let refreshing = false;

  function refreshLabels() {
    for (const select of document.querySelectorAll(".choice-field > select")) {
      const field = fields.get(select);
      if (field) refreshField(field);
    }
  }

  function refreshSoon() {
    if (refreshing) return;
    refreshing = true;
    queueMicrotask(() => {
      refreshing = false;
      refreshLabels();
    });
  }

  function setCurrent(entry, reveal = true) {
    if (!open) return;
    open.current?.row.removeAttribute("data-current");
    open.current = entry;
    if (!entry) {
      list.removeAttribute("aria-activedescendant");
      return;
    }
    entry.row.setAttribute("data-current", "");
    list.setAttribute("aria-activedescendant", entry.row.id);
    if (!reveal) return;
    const row = entry.row.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top - 4;
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom + 4;
  }

  function filter() {
    if (!open || open.closing) return;
    const words = searchable(search.value).split(/\s+/).filter(Boolean);
    open.available = [];
    let matches = false;
    for (const entry of open.entries) {
      const visible = words.every(word => entry.search.includes(word));
      entry.row.hidden = !visible;
      matches ||= visible;
      if (visible && !entry.disabled) open.available.push(entry);
    }
    empty.hidden = matches;
    list.hidden = !matches;
    list.scrollTop = 0;
    setCurrent(open.available.find(entry => entry.option.selected) ?? open.available[0]);
  }

  function show(field) {
    if (open || !field.select.getClientRects().length || field.select.matches(":disabled")) return;
    const entries = Array.from(field.select.options).filter(option => !option.hidden && !option.parentElement.matches("optgroup[hidden]")).map(entryFor);
    if (!entries.length) return;
    refreshField(field);
    open = { field, entries, available: [], current: null, closing: false, typed: "", typedAt: 0 };
    title.textContent = fieldName(field.select);
    dismiss.setAttribute("aria-label", translateText("Закрити"));
    search.placeholder = translateText("Пошук");
    search.setAttribute("aria-label", search.placeholder);
    empty.textContent = translateText("Нічого не знайдено");
    search.value = "";
    searchBox.hidden = entries.length < searchThreshold;
    dialog.toggleAttribute("data-searchable", !searchBox.hidden);
    list.replaceChildren(...entries.map(entry => entry.row));
    positionMenu(dialog, field.trigger, entries.length);
    field.trigger.setAttribute("aria-expanded", "true");
    dialog.showModal();
    filter();
    list.focus({ preventScroll: true });
  }

  function close(immediate = false, refocus = true) {
    if (!open || (open.closing && !immediate)) return;
    const closing = open;
    closing.closing = true;
    const finish = () => {
      if (open !== closing) return;
      open = null;
      dialog.close();
      dialog.removeAttribute("data-closing");
      closing.field.trigger.setAttribute("aria-expanded", "false");
      if (refocus && closing.field.trigger.isConnected) closing.field.trigger.focus({ preventScroll: true });
    };
    if (!immediate && !reducedMotion.matches) {
      dialog.setAttribute("data-closing", "");
      const animation = dialog.getAnimations().find(item => item.animationName === "choice-dismiss");
      if (animation) {
        animation.finished.then(finish, finish);
        return;
      }
    }
    finish();
  }

  function choose(entry) {
    if (!open || open.closing || !entry || entry.disabled) return;
    const { field } = open;
    const { select } = field;
    if (!select.contains(entry.option) || select.matches(":disabled")) {
      close();
      return;
    }
    const changed = select.selectedIndex !== entry.option.index;
    select.selectedIndex = entry.option.index;
    for (const item of open.entries) item.row.setAttribute("aria-selected", String(item === entry));
    refreshField(field);
    close();
    if (!changed) return;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function move(key) {
    const options = open.available;
    if (!options.length) return;
    const selected = options.indexOf(open.current);
    const rowsPerPage = Math.max(1, Math.floor(list.clientHeight / (open.current?.row.offsetHeight || 45)));
    const direction = { ArrowUp: -1, ArrowDown: 1, PageUp: -rowsPerPage, PageDown: rowsPerPage };
    const next = key === "Home" ? 0 : key === "End" ? options.length - 1 : selected + direction[key];
    setCurrent(options[Math.max(0, Math.min(next, options.length - 1))]);
  }

  dialog.addEventListener("keydown", event => {
    if (!open || open.closing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    const inSearch = event.target === search;
    if (!inSearch && event.target !== list) return;
    if ((["ArrowDown", "ArrowUp"].includes(event.key) || !inSearch && ["Home", "End", "PageUp", "PageDown"].includes(event.key)) && !list.hidden) {
      event.preventDefault();
      list.focus({ preventScroll: true });
      move(event.key);
    } else if (event.key === "Enter" || (!inSearch && event.key === " ")) {
      event.preventDefault();
      choose(open.current);
    } else if (!inSearch && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!searchBox.hidden) {
        search.value += event.key;
        filter();
        search.focus({ preventScroll: true });
      } else {
        const now = performance.now();
        const key = searchable(event.key);
        open.typed = now - open.typedAt > 680 || open.typed === key ? key : open.typed + key;
        open.typedAt = now;
        const start = open.available.indexOf(open.current) + 1;
        const ordered = [...open.available.slice(start), ...open.available.slice(0, start)];
        const entry = ordered.find(option => option.search.startsWith(open.typed));
        if (entry) setCurrent(entry);
      }
    }
  });

  search.addEventListener("input", filter);
  dismiss.addEventListener("click", () => close());
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
  dialog.addEventListener("click", event => {
    if (!open) return;
    const row = event.target.closest("[data-choice-index]");
    if (row) choose(open.entries.find(entry => entry.row === row));
    else if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
    }
  });
  for (const event of ["wheel", "touchmove"]) {
    dialog.addEventListener(event, input => { if (!list.contains(input.target)) input.preventDefault(); }, { passive: false });
  }

  function bind(select) {
    if (fields.has(select) || select.multiple || select.size > 1) return;
    const frame = document.createElement("span");
    frame.className = "choice-field";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "choice-trigger";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", dialog.id);
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("data-original-language", "");
    trigger.innerHTML = icon("chevron");
    const field = { select, trigger };
    fields.set(select, field);
    select.before(frame);
    frame.append(select, trigger);
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    refreshField(field);
    select.addEventListener("focus", () => trigger.focus({ preventScroll: true }));
    select.addEventListener("click", event => { event.preventDefault(); show(field); });
    trigger.addEventListener("focus", () => refreshField(field));
    trigger.addEventListener("click", () => show(field));
    trigger.addEventListener("keydown", event => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      show(field);
    });
  }

  function scan(root) {
    if (root instanceof HTMLSelectElement) bind(root);
    else for (const select of root.querySelectorAll("select")) bind(select);
  }

  scan(document.body);
  new MutationObserver(records => {
    let refresh = false;
    for (const record of records) {
      if (dialog.contains(record.target)) continue;
      const node = record.target.parentElement;
      if (record.target instanceof HTMLSelectElement || node?.closest("select") || record.attributeName === "disabled") refresh = true;
      for (const added of record.addedNodes) {
        if (added instanceof HTMLElement) scan(added);
      }
      if (record.removedNodes.length) refresh = true;
    }
    if (open && !open.field.select.isConnected) close(true, false);
    if (refresh) refreshSoon();
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "aria-label", "aria-labelledby", "label"] });

  for (const event of ["click", "change", "reset"]) document.addEventListener(event, refreshSoon);
  document.addEventListener("interfacechange", () => { close(true, false); refreshSoon(); });
  function reposition() {
    if (!open) return;
    if (!open.field.trigger.getClientRects().length) close(true, false);
    else positionMenu(dialog, open.field.trigger, open.entries.length);
  }
  window.addEventListener("resize", reposition);
  window.visualViewport?.addEventListener("resize", reposition);
  window.visualViewport?.addEventListener("scroll", reposition);
  window.addEventListener("hashchange", () => close(true, false));
}

installChoiceMenus();
