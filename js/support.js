import { footer, heading } from "./home.js";
import { getInterfaceLanguage, translateText } from "./interface-language.js";
import { createTrackingKey, requestTicket, setupTicketHistory, supportError, validTrackingKey } from "./support-tickets.js";
import { copy, escape, icon } from "./ui.js";

const draftKey = "quabla.support.draft";
const categories = {
  bug: "Помилка на сайті",
  content: "Виправлення матеріалу",
  suggestion: "Пропозиція",
};
const questions = [
  ["Як знайти тему на карті?", "Відкрийте фільтри карти та введіть назву теми або статті. Наведіть курсор на вузол або торкніться його, щоб побачити пов’язані теми.", "#/map", "Карта знань"],
  ["Як підібрати задачі?", "Виберіть науку, тему й підтему. У фільтрах можна задати складність від 1 до 10, рік або олімпіаду.", "#/problems", "Задачі"],
  ["Де знайти рисунок, підказку чи розв’язання?", "Відкрийте відповідну кнопку в картці задачі. Якщо рисунка чи розв’язання немає в картці, перевірте матеріали за посиланням на джерело.", "#/problems", "Задачі"],
  ["Як перенести бібліотеку в інший браузер?", "Експортуйте резервну копію JSON у налаштуваннях та імпортуйте її в іншому браузері. Це перенесе закладки, історію і читацькі позначки.", "#/settings", "Налаштування"],
  ["Де змінити мову або тему оформлення?", "Відкрийте меню зі значком глобуса у верхній панелі для зміни мови. Кнопка поруч перемикає світлу й темну тему."],
];

const searchKey = text => text.normalize("NFD").replace(/\p{Mark}/gu, "").toLocaleLowerCase(getInterfaceLanguage());

function loadDraft() {
  try {
    return JSON.parse(localStorage.getItem(draftKey)) ?? {};
  } catch {
    return {};
  }
}

export function renderSupport(root, params) {
  root.innerHTML = `<div class="page support-page">
    ${heading("Допомога", "Знайдіть відповідь на запитання або повідомте про проблему в QUABLA.")}
    <div class="support-grid">
      <section class="support-faq" aria-labelledby="support-faq-title">
        <h2 id="support-faq-title">Часті запитання</h2>
        <label class="support-search">
          ${icon("search")}
          <span class="sr-only">Пошук у довідці</span>
          <input type="search" placeholder="Пошук у довідці" aria-controls="support-answers">
        </label>
        <div id="support-answers" class="support-answers">
          ${questions.map(([question, answer, href, label]) => `<details>
            <summary><span>${escape(question)}</span>${icon("chevron")}</summary>
            <p>${escape(answer)}</p>
            ${href ? `<a class="support-answer-link" href="${href}">${escape(label)}${icon("arrow")}</a>` : ""}
          </details>`).join("")}
        </div>
        <p class="muted support-no-results" role="status" hidden>За цим запитом немає відповідей.</p>
      </section>
      <section class="support-report" aria-labelledby="support-report-title">
        <h2 id="support-report-title">Написати в підтримку</h2>
        <p class="support-report-intro">Опишіть помилку, запропонуйте виправлення чи поділіться ідеєю.</p>
        <form method="post">
          <label for="support-category">Тип звернення</label>
          <select id="support-category">
            ${Object.entries(categories).map(([key, label]) => `<option value="${key}">${escape(label)}</option>`).join("")}
          </select>
          <label for="support-title">Заголовок звернення</label>
          <input id="support-title" name="title" maxlength="100" required>
          <label for="support-location">Посилання або номер задачі (необов’язково)</label>
          <input id="support-location" maxlength="200">
          <label for="support-description">Опис звернення</label>
          <textarea id="support-description" rows="5" maxlength="2000" placeholder="Що сталося і як це повторити?" required></textarea>
          <label for="support-screenshot">Скриншот (необов’язково)</label>
          <input id="support-screenshot" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" aria-describedby="support-file-hint">
          <p id="support-file-hint" class="muted support-file-hint">PNG, JPEG або WebP до 5 МБ.</p>
          <div class="support-preview" hidden>
            <img alt="">
            <button type="button" class="btn small" data-support-remove-image>${icon("close")}Прибрати скриншот</button>
          </div>
          <div class="support-actions">
            <button type="submit" class="btn primary">Надіслати звернення${icon("arrow")}</button>
            <button type="button" class="btn" data-support-copy>${icon("copy")}Скопіювати звернення</button>
          </div>
          <p class="support-send-status" role="status" data-support-send-status></p>
          <div class="support-draft">
            <p class="muted" role="status" data-support-draft></p>
            <button type="button" class="btn small" data-support-clear hidden>Очистити чернетку</button>
          </div>
        </form>
      </section>
    </div>
    <section class="support-tickets support-report" aria-labelledby="support-ticket-title">
      <h2 id="support-ticket-title" tabindex="-1">Мої звернення</h2>
      <ul class="support-ticket-list"></ul>
      <p class="support-ticket-status muted" role="status"></p>
      <div class="support-ticket-details"></div>
    </section>
    ${footer()}
  </div>`;

  const controller = new AbortController();
  const { signal } = controller;
  const addTicket = setupTicketHistory(root, params, signal);
  const search = root.querySelector(".support-search input");
  const answers = [...root.querySelectorAll(".support-answers details")];
  const empty = root.querySelector(".support-no-results");

  function filterQuestions() {
    const terms = searchKey(search.value).split(/\s+/).filter(Boolean);
    answers.forEach((answer, index) => {
      const [question, details] = questions[index];
      const text = searchKey(`${translateText(question)} ${translateText(details)}`);
      answer.hidden = !terms.every(term => text.includes(term));
    });
    empty.hidden = answers.some(answer => !answer.hidden);
  }

  search.addEventListener("input", filterQuestions, { signal });
  document.addEventListener("interfacechange", filterQuestions, { signal });

  const form = root.querySelector(".support-report form");
  const category = root.querySelector("#support-category");
  const title = root.querySelector("#support-title");
  const reference = root.querySelector("#support-location");
  const description = root.querySelector("#support-description");
  const file = root.querySelector("#support-screenshot");
  const preview = root.querySelector(".support-preview");
  const previewImage = preview.querySelector("img");
  const sendStatus = root.querySelector("[data-support-send-status]");
  const clear = root.querySelector("[data-support-clear]");
  const status = root.querySelector("[data-support-draft]");
  const draft = loadDraft();
  let requestKey = validTrackingKey(draft.key) ? draft.key : "";
  let objectUrl;
  let sending = false;
  const defaultCategory = category.value;
  if (Object.hasOwn(categories, draft.category)) category.value = draft.category;
  title.value = typeof draft.title === "string" ? draft.title.slice(0, title.maxLength) : "";
  reference.value = typeof draft.location === "string" ? draft.location.slice(0, reference.maxLength) : "";
  description.value = typeof draft.description === "string" ? draft.description.slice(0, description.maxLength) : "";

  function storeDraft() {
    const hasDraft = category.value !== defaultCategory || title.value || reference.value || description.value || requestKey;
    let message = "";
    try {
      if (hasDraft) {
        localStorage.setItem(draftKey, JSON.stringify({
          category: category.value,
          title: title.value,
          location: reference.value,
          description: description.value,
          key: requestKey,
        }));
        message = "Чернетку збережено в цьому браузері.";
      } else {
        localStorage.removeItem(draftKey);
      }
    } catch {
      if (hasDraft) message = "Не вдалося зберегти чернетку в браузері.";
    }
    clear.hidden = !hasDraft;
    if (status.textContent !== translateText(message)) status.textContent = message;
  }

  function validate() {
    for (const field of [title, description]) {
      field.setCustomValidity(field.value.trim() ? "" : translateText("Заповніть це поле."));
    }
    return form.reportValidity();
  }

  function updatePreview() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    const image = file.files[0];
    const error = image?.size > 5 * 1024 * 1024 ? "file-too-large" :
      image && (!image.size || !/\.(png|jpe?g|webp)$/i.test(image.name)) ? "invalid-screenshot" : "";
    file.setCustomValidity(error ? translateText(supportError(error)) : "");
    if (image && !error) objectUrl = URL.createObjectURL(image);
    preview.hidden = !objectUrl;
    if (objectUrl) previewImage.src = objectUrl;
    else previewImage.removeAttribute("src");
    sendStatus.textContent = error ? supportError(error) : "";
  }

  function issueBody() {
    const details = [`**${translateText("Тип звернення")}** — ${translateText(categories[category.value])}`];
    if (reference.value.trim()) details.push(`**${translateText("Посилання або номер задачі")}** — ${reference.value.trim()}`);
    details.push(description.value.trim());
    return details.join("\n\n");
  }

  form.addEventListener("input", event => {
    if (event.target === file) return;
    event.target.setCustomValidity("");
    storeDraft();
  }, { signal });
  file.addEventListener("change", updatePreview, { signal });
  preview.querySelector("button").addEventListener("click", () => {
    file.value = "";
    updatePreview();
    file.focus();
  }, { signal });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || !validate()) return;
    const body = new FormData();
    body.set("category", category.value);
    body.set("title", title.value.trim());
    body.set("reference", reference.value.trim());
    body.set("description", description.value.trim());
    if (file.files[0]) body.set("screenshot", file.files[0]);
    const key = requestKey || createTrackingKey();
    requestKey = key;
    storeDraft();
    sending = true;
    for (const field of form.elements) field.disabled = true;
    sendStatus.textContent = "Надсилаємо звернення…";
    try {
      const { ticket, error } = await requestTicket(key, { data: body, signal });
      if (signal.aborted) return;
      requestKey = "";
      if (!error) form.reset();
      updatePreview();
      storeDraft();
      sendStatus.textContent = error ? "Попереднє звернення вже надійшло. Зміни збережено в чернетці." : "Звернення надіслано.";
      addTicket(ticket, key);
    } catch (error) {
      if (!signal.aborted) sendStatus.textContent = supportError(error.message);
    } finally {
      sending = false;
      for (const field of form.elements) field.disabled = false;
    }
  }, { signal });

  root.querySelector("[data-support-copy]").addEventListener("click", () => {
    if (validate()) void copy(`${title.value.trim()}\n\n${issueBody()}`);
  }, { signal });

  clear.addEventListener("click", () => {
    form.reset();
    requestKey = "";
    title.setCustomValidity("");
    description.setCustomValidity("");
    updatePreview();
    storeDraft();
    title.focus();
  }, { signal });

  storeDraft();
  return () => {
    controller.abort();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  };
}
