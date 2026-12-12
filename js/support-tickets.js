import { getInterfaceLanguage, translateText } from "./interface-language.js";
import { supportStatuses as labels } from "./support-labels.js";
import { copy, escape, icon } from "./ui.js";

const savedTickets = "quabla.support.tickets";
const errors = {
  "file-too-large": "Розмір скриншота перевищує 5 МБ.",
  "invalid-screenshot": "Виберіть скриншот у форматі PNG, JPEG або WebP.",
  "invalid-report": "Перевірте заголовок і опис звернення.",
  "rate-limit": "Забагато звернень. Спробуйте ще раз пізніше.",
  "not-found": "Звернення за цим посиланням не знайдено.",
};

export const validTrackingKey = key => typeof key === "string" && /^[a-f0-9]{64}$/.test(key);
export const createTrackingKey = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
export const supportError = code => errors[code] ?? "Служба підтримки зараз недоступна. Спробуйте пізніше.";
const validId = id => typeof id === "string" && /^[a-f0-9-]{36}$/.test(id);

export async function requestTicket(key, { id = "", data, signal } = {}) {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const configuredApi = local ? "" : document.querySelector('meta[name="quabla-support-api"]')?.content.trim();
  const base = new URL(configuredApi || "api/support/", document.baseURI);
  const url = new URL(id ? `tickets/${encodeURIComponent(id)}` : "tickets", base);
  const response = await fetch(url, {
    method: data ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}` },
    body: data,
    signal,
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("service-unavailable");
  }
  if (!response.ok && response.status !== 409) throw new Error(result.error);
  if (!validId(result.ticket?.id)) throw new Error("service-unavailable");
  return result;
}

function loadTickets() {
  try {
    const items = JSON.parse(localStorage.getItem(savedTickets));
    return Array.isArray(items) ? items.filter(item => validId(item?.id) && validTrackingKey(item.key)) : [];
  } catch {
    return [];
  }
}

function trackingUrl({ id, key }) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = `/support?${new URLSearchParams({ ticket: id, key })}`;
  return url.href;
}

function displayDate(value) {
  return new Intl.DateTimeFormat(getInterfaceLanguage(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function setupTicketHistory(root, params, signal) {
  const section = root.querySelector(".support-tickets");
  const list = section.querySelector(".support-ticket-list");
  const details = section.querySelector(".support-ticket-details");
  const status = section.querySelector(".support-ticket-status");
  let tickets = loadTickets();
  let active;
  let currentTicket;
  let sequence = 0;

  function renderList() {
    list.innerHTML = tickets.length ? tickets.map(ticket => `<li>
      <button class="btn support-ticket-link" type="button" data-ticket-id="${ticket.id}" aria-pressed="${active?.id === ticket.id}">
        <span data-original-language>${escape(ticket.title || ticket.id)}</span>${icon("chevron")}
      </button>
    </li>`).join("") : `<li class="muted">Тут з’являться надіслані з цього браузера звернення.</li>`;
  }

  function renderDetails(ticket) {
    const label = labels[ticket.status] || labels.received;
    details.innerHTML = `<h3 data-original-language>${escape(ticket.title)}</h3>
      <dl class="support-ticket-meta">
        <div><dt>Статус</dt><dd><span class="support-ticket-badge" data-status="${escape(ticket.status)}">${label}</span></dd></div>
        <div><dt>Оновлено</dt><dd data-original-language>${escape(displayDate(ticket.updatedAt))}</dd></div>
        <div><dt>Номер звернення</dt><dd><code>${ticket.id}</code></dd></div>
      </dl>
      ${ticket.hasScreenshot ? `<p class="support-ticket-attachment">${icon("image")}Скриншот прикріплено</p>` : ""}
      ${ticket.reply ? `<h4>Відповідь підтримки</h4><p class="support-ticket-reply" data-original-language>${escape(ticket.reply)}</p>` : ""}
      <div class="support-actions">
        <button type="button" class="btn small" data-support-refresh>${icon("reset")}Оновити статус</button>
        <button type="button" class="btn small" data-support-link>${icon("link")}Скопіювати посилання на звернення</button>
      </div>`;
  }

  function remember(ticket, key, { show = false, updateUrl = true } = {}) {
    active = { id: ticket.id, key, title: ticket.title };
    currentTicket = ticket;
    tickets = [active, ...tickets.filter(item => item.id !== ticket.id)];
    try { localStorage.setItem(savedTickets, JSON.stringify(tickets)); } catch { /* The tracking link is still available. */ }
    renderList();
    renderDetails(ticket);
    if (updateUrl) history.replaceState(history.state, "", trackingUrl(active));
    if (show) section.querySelector("h2").focus();
  }

  async function lookup(entry, { show = false, announce = false, updateUrl = true } = {}) {
    const run = ++sequence;
    active = entry;
    currentTicket = null;
    renderList();
    details.replaceChildren();
    status.textContent = "Оновлюємо статус звернення…";
    try {
      const { ticket } = await requestTicket(entry.key, { id: entry.id, signal });
      if (run !== sequence || signal.aborted) return;
      remember(ticket, entry.key, { show, updateUrl });
      status.textContent = announce ? "Статус звернення оновлено." : "";
    } catch (error) {
      if (run !== sequence || signal.aborted) return;
      status.textContent = supportError(error.message);
      details.innerHTML = `<button type="button" class="btn small" data-support-refresh>${icon("reset")}Оновити статус</button>`;
      if (show) section.querySelector("h2").focus();
    }
  }

  section.addEventListener("click", event => {
    const control = event.target.closest("button");
    if (!control) return;
    if (control.dataset.ticketId) {
      const entry = tickets.find(ticket => ticket.id === control.dataset.ticketId);
      if (entry) void lookup(entry);
    }
    if (control.hasAttribute("data-support-refresh") && active) void lookup(active, { announce: true });
    if (control.hasAttribute("data-support-link") && active) void copy(trackingUrl(active));
  }, { signal });
  document.addEventListener("interfacechange", () => {
    if (currentTicket) renderDetails(currentTicket);
  }, { signal });

  renderList();
  const id = params?.get("ticket");
  const key = params?.get("key");
  if (validId(id) && validTrackingKey(key)) void lookup({ id, key }, { show: true });
  else if (tickets.length) void lookup(tickets[0], { updateUrl: false });

  return (ticket, trackingKey, { show = true, notice = "" } = {}) => {
    sequence++;
    status.textContent = notice;
    remember(ticket, trackingKey, { show });
  };
}
