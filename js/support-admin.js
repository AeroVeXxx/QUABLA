import { defaultLanguage, interfaceLanguage, setInterfaceLanguage, translateText } from "./interface-language.js";
import { supportCategories, supportStatuses } from "./support-labels.js";
import { $, escape } from "./ui.js";

const api = "/api/support/admin/";
const errors = {
  "invalid-key": "Ключ власника не підійшов.",
  "sign-in-required": "Сеанс завершився. Увійдіть знову.",
  "too-many-attempts": "Забагато спроб входу. Спробуйте пізніше.",
  "ticket-changed": "Звернення змінилося. Відкрийте його знову перед збереженням.",
  "not-found": "Звернення не знайдено.",
  "invalid-input": "Перевірте введені дані.",
  "origin-denied": "Відкрийте панель за адресою сервера підтримки.",
};

let preferences = {};
try { preferences = JSON.parse(localStorage.getItem("fractal.library.v1"))?.prefs ?? {}; } catch { /* Use defaults. */ }
const language = interfaceLanguage(preferences.language, defaultLanguage);
const dark = preferences.theme === "dark" || (preferences.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
document.documentElement.dataset.theme = dark ? "dark" : "light";
setInterfaceLanguage(language);
document.title = `${translateText("Панель підтримки")} · QUABLA`;

const notice = $("#admin-notice");
const login = $("#admin-login");
const loginForm = $("#admin-login-form");
const loginKey = $("#admin-owner-key");
const logout = $("#admin-logout");
const workspace = $("#admin-workspace");
const list = $("#admin-tickets");
const listNotice = $("#admin-list-notice");
const details = $("#admin-details");
const statusFilter = $("#admin-status-filter");
const search = $("#admin-search");
const pagination = $("#admin-pagination");
const previous = $("#admin-prev");
const next = $("#admin-next");
const pageNumber = $("#admin-page-number");
const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
const emptyDetail = '<p class="muted">Виберіть звернення зі списку.</p>';
let page = 1;
let tickets = [];
let ticketId = "";
let queueRequest = 0;
let detailRequest = 0;

const options = selected => Object.entries(supportStatuses).map(([key, label]) =>
  `<option value="${key}"${key === selected ? " selected" : ""}>${label}</option>`).join("");
statusFilter.innerHTML = '<option value="">Усі статуси</option>' + options("");

async function request(resource, method = "GET", data) {
  const response = await fetch(api + resource, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    ...(data === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "service-unavailable");
  return result;
}

function errorText(error) {
  return errors[error.message] ?? "Служба підтримки зараз недоступна. Спробуйте пізніше.";
}

function lock(message = "") {
  queueRequest++;
  detailRequest++;
  tickets = [];
  ticketId = "";
  page = 1;
  list.replaceChildren();
  details.innerHTML = emptyDetail;
  workspace.hidden = true;
  logout.hidden = true;
  notice.textContent = message;
  login.hidden = false;
}

function showError(error, target) {
  if (error.message === "sign-in-required") lock(errorText(error));
  else target.textContent = errorText(error);
}

const badge = status => `<span class="support-ticket-badge" data-status="${escape(status)}">${supportStatuses[status] || ""}</span>`;

function renderQueue() {
  list.innerHTML = tickets.map(ticket => `<li>
    <button type="button" class="btn support-ticket-link" data-ticket="${escape(ticket.id)}" aria-pressed="${ticket.id === ticketId}">
      <span data-original-language>${escape(ticket.title)}</span>${badge(ticket.status)}
    </button>
  </li>`).join("");
}

async function loadQueue() {
  const run = ++queueRequest;
  listNotice.textContent = "Завантажуємо звернення…";
  const params = new URLSearchParams({ status: statusFilter.value, q: search.value.trim(), page });
  try {
    const result = await request(`tickets?${params}`);
    if (run !== queueRequest) return;
    ({ page, tickets } = result);
    renderQueue();
    pageNumber.textContent = `${page} / ${result.pages}`;
    previous.disabled = page <= 1;
    next.disabled = page >= result.pages;
    pagination.hidden = result.pages <= 1;
    listNotice.textContent = result.total ? "" : "Звернень за цим запитом немає.";
  } catch (error) {
    if (run === queueRequest) showError(error, listNotice);
  }
}

function renderTicket(ticket) {
  const id = encodeURIComponent(ticket.id);
  const file = `${api}tickets/${id}/screenshot`;
  details.innerHTML = `<h2 data-original-language>${escape(ticket.title)}</h2>
    <dl class="support-ticket-meta">
      <div><dt>Номер звернення</dt><dd><code>${escape(ticket.id)}</code></dd></div>
      <div><dt>Тип звернення</dt><dd>${supportCategories[ticket.category] || ""}</dd></div>
      <div><dt>Оновлено</dt><dd data-original-language>${escape(date.format(new Date(ticket.updatedAt)))}</dd></div>
    </dl>
    ${ticket.reference ? `<h3>Посилання або номер задачі</h3><p class="admin-detail-body" data-original-language>${escape(ticket.reference)}</p>` : ""}
    <h3>Опис звернення</h3>
    <p class="admin-detail-body" data-original-language>${escape(ticket.description)}</p>
    ${ticket.hasScreenshot ? `<h3>Скриншот</h3><a class="admin-screenshot" href="${file}" target="_blank" rel="noopener noreferrer"><img src="${file}" alt="">Відкрити оригінал скриншота</a>` : ""}
    <form class="admin-edit" data-ticket="${escape(ticket.id)}" data-version="${escape(ticket.updatedAt)}" method="post">
      <label for="admin-ticket-status">Статус</label>
      <select id="admin-ticket-status">${options(ticket.status)}</select>
      <label for="admin-reply">Відповідь підтримки</label>
      <textarea id="admin-reply" rows="5" maxlength="2000"></textarea>
      <div class="admin-edit-actions">
        <button class="btn primary" type="submit">Зберегти відповідь і статус</button>
        <p class="muted" role="status" data-edit-notice></p>
      </div>
    </form>`;
  $("#admin-reply", details).value = ticket.reply;
}

async function openTicket(id) {
  const run = ++detailRequest;
  ticketId = id;
  renderQueue();
  details.innerHTML = '<p class="muted" role="status">Завантажуємо звернення…</p>';
  try {
    const { ticket } = await request(`tickets/${encodeURIComponent(id)}`);
    if (run !== detailRequest) return;
    renderTicket(ticket);
    details.focus();
  } catch (error) {
    if (run === detailRequest) showError(error, details);
  }
}

function unlock() {
  notice.textContent = "";
  loginForm.reset();
  login.hidden = true;
  workspace.hidden = false;
  logout.hidden = false;
  void loadQueue();
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("button", loginForm);
  button.disabled = true;
  notice.textContent = "Перевіряємо доступ…";
  try {
    await request("session", "POST", { key: loginKey.value });
    unlock();
  } catch (error) {
    notice.textContent = errorText(error);
    loginKey.focus();
    loginKey.select();
  } finally {
    button.disabled = false;
  }
});

logout.addEventListener("click", async () => {
  logout.disabled = true;
  try {
    await request("session", "DELETE");
    lock();
    loginKey.focus();
  } catch (error) {
    showError(error, notice);
  } finally {
    logout.disabled = false;
  }
});

function filterQueue() {
  page = 1;
  void loadQueue();
}

$("#admin-filter").addEventListener("submit", event => {
  event.preventDefault();
  filterQueue();
});
statusFilter.addEventListener("change", filterQueue);
previous.addEventListener("click", () => { page--; void loadQueue(); });
next.addEventListener("click", () => { page++; void loadQueue(); });
list.addEventListener("click", event => {
  const control = event.target.closest("button[data-ticket]");
  if (control) void openTicket(control.dataset.ticket);
});

details.addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.target;
  const button = $('button[type="submit"]', form);
  const editNotice = $("[data-edit-notice]", form);
  const fields = { status: $("#admin-ticket-status", form), reply: $("#admin-reply", form) };
  const data = { status: fields.status.value, reply: fields.reply.value, updatedAt: form.dataset.version };
  const id = form.dataset.ticket;
  for (const control of [button, ...Object.values(fields)]) control.disabled = true;
  editNotice.textContent = "Зберігаємо зміни…";
  try {
    const { ticket } = await request(`tickets/${encodeURIComponent(id)}`, "PATCH", data);
    if (form.isConnected) {
      renderTicket(ticket);
      $("[data-edit-notice]", details).textContent = "Відповідь і статус збережено.";
      $('button[type="submit"]', details).focus();
    }
    if (!workspace.hidden) void loadQueue();
  } catch (error) {
    if (form.isConnected) showError(error, editNotice);
  } finally {
    for (const control of [button, ...Object.values(fields)]) control.disabled = false;
  }
});

request("session").then(unlock).catch(error => lock(error.message === "sign-in-required" ? "" : errorText(error)));
