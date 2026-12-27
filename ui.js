"use strict";
const labels = {
  en: {
    load: "Open saved agent ↑",
    title: "Build a Telegram agent",
    sub: "Choose a starting point. Replace the demo details with your own.",
    profile: "01   Identity",
    name: "Display name",
    welcome: "Greeting for /start",
    instructions: "AI instructions",
    knowledge: "02   Answers",
    q: "Question",
    a: "Answer",
    add: "+ Add answer",
    remove: "Remove",
    fallback: "Default reply",
    model: "API429 model ID",
    tokens: "Maximum reply tokens",
    settings: "03   Response settings",
    limits: "50–1200 tokens. Keep keys and personal data out of this file.",
    download: "Export JSON ↓",
    preview: "Live preview",
    status: "●  Offline",
    note: "Try a saved question. Other messages get your default reply. AI runs only in the bot with --ai.",
    run: "Try the exported agent",
    how: "Place agent.json beside runner.js and run this offline check with Node 22+. See README for Telegram setup.",
    placeholder: "Test a question…",
    send: "Send",
    reset: "Restart",
    error:
      "Fill in all fields. Use a valid model ID, distinct questions without slash commands and 50–1200 tokens.",
    confirm: "Replace your edits with the new settings?",
    done: "Exported agent.json",
  },
  ru: {
    load: "Открыть файл агента ↑",
    title: "Создайте Telegram-агента",
    sub: "Выберите шаблон и замените примеры своими данными.",
    profile: "01   Профиль",
    name: "Имя для предпросмотра",
    welcome: "Приветствие по /start",
    instructions: "Инструкция для ИИ",
    knowledge: "02   База знаний",
    q: "Вопрос",
    a: "Ответ",
    add: "+ Добавить ответ",
    remove: "Удалить",
    fallback: "Ответ по умолчанию",
    model: "ID модели API429",
    tokens: "Лимит токенов ответа",
    settings: "03   Настройки ответов",
    limits: "От 50 до 1200 токенов. Не указывайте ключи и персональные данные.",
    download: "Скачать JSON ↓",
    preview: "Предпросмотр",
    status: "●  Офлайн",
    note: "Выберите вопрос из базы. Остальные получат ответ по умолчанию. ИИ доступен при запуске бота с --ai.",
    run: "Проверьте агента",
    how: "Положите agent.json рядом с runner.js и запустите локальную проверку в Node 22+. Подключение к Telegram описано в README.ru.md.",
    placeholder: "Задайте вопрос…",
    send: "Отправить",
    reset: "Заново",
    error:
      "Заполните все поля. Проверьте ID модели, разные вопросы без команд и лимит токенов от 50 до 1200.",
    confirm: "Заменить ваши правки новыми настройками?",
    done: "Файл agent.json сохранён",
  },
};
const $ = (id) => document.getElementById(id);
const el = (tag, value) => {
  const e = document.createElement(tag);
  e.textContent = value;
  return e;
};
let lang = navigator.language.startsWith("ru") ? "ru" : "en",
  preset = 0,
  config = Agent.template(lang),
  dirty = false;
let last = config.faq[0].q,
  timer;
const t = (k) => labels[lang][k];
function fields(target, obj, keys) {
  for (const k of keys) {
    const label = el("label", t(k)),
      input = el(
        ["welcome", "instructions", "fallback", "a"].includes(k)
          ? "textarea"
          : "input",
        "",
      );
    if (k === "tokens") {
      input.type = "number";
      input.min = "50";
      input.max = "1200";
    } else input.maxLength = Agent.limits[k];
    input.value = obj[k];
    input.oninput = () => {
      obj[k] = k === "tokens" ? Number(input.value) : input.value;
      dirty = true;
      preview();
    };
    label.append(input);
    target.append(label);
  }
}
function preview() {
  $("bot").textContent = config.name;
  const bubble = (value, cls) => {
    const d = el("div", value);
    d.className = cls;
    return d;
  };
  $("dialog").replaceChildren(bubble(config.welcome, "reply"));
  if (last)
    $("dialog").append(
      bubble(last, "user"),
      bubble(Agent.route(config, last).text, "reply"),
    );
  $("dialog").scrollTop = $("dialog").scrollHeight;
  $("quick").replaceChildren();
  for (const { q } of config.faq.filter((x) => x.q.trim())) {
    const b = el("button", q);
    b.onclick = () => {
      last = q;
      preview();
    };
    $("quick").append(b);
  }
}
function draw() {
  document.documentElement.lang = lang;
  document
    .querySelectorAll("[data-label]")
    .forEach((e) => (e.textContent = t(e.dataset.label)));
  $("lang").textContent = lang === "en" ? "Русский" : "English";
  $("question").placeholder = t("placeholder");
  $("question").setAttribute("aria-label", t("placeholder"));
  $("ask").querySelector("button").setAttribute("aria-label", t("send"));
  for (const k of ["profile", "knowledge", "settings", "templates"])
    $(k).replaceChildren();
  Agent.presets[lang].forEach(([name], i) => {
    const b = el("button", name);
    b.setAttribute("aria-pressed", String(i === preset));
    b.onclick = () => {
      if (dirty && !confirm(t("confirm"))) return;
      dirty = false;
      preset = i;
      config = Agent.template(lang, i);
      last = config.faq[0].q;
      draw();
    };
    $("templates").append(b);
  });
  fields($("profile"), config, ["name", "welcome", "instructions"]);
  config.faq.forEach((row, i) => {
    const d = el("div", "");
    d.className = "pair";
    const b = el("button", t("remove"));
    b.onclick = () => {
      config.faq.splice(i, 1);
      dirty = true;
      draw();
    };
    d.append(b);
    fields(d, row, ["q", "a"]);
    $("knowledge").append(d);
  });
  $("add").disabled = config.faq.length >= 12;
  fields($("settings"), config, ["fallback", "model", "tokens"]);
  preview();
}
$("lang").onclick = () => {
  lang = lang === "en" ? "ru" : "en";
  if (!dirty) {
    config = Agent.template(lang, preset);
    last = config.faq[0].q;
  }
  draw();
};
$("reset").onclick = () => {
  last = "";
  $("question").value = "";
  preview();
};
$("ask").onsubmit = (e) => {
  e.preventDefault();
  last = $("question").value.trim();
  $("question").value = "";
  preview();
};
$("add").onclick = () => {
  config.faq.push({ q: "", a: "" });
  dirty = true;
  draw();
  $("knowledge").lastChild.querySelector("input").focus();
};
function notify(message) {
  clearTimeout(timer);
  $("alert").textContent = message;
  timer = setTimeout(() => ($("alert").textContent = ""), 6000);
}
$("download").onclick = () => {
  if (!Agent.valid(config)) {
    notify(t("error"));
    return;
  }
  const a = el("a", "");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(config, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  a.download = "agent.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  notify(t("done"));
};
draw();

$("load").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  $("file").value = "";
  if (!file) return;
  try {
    if (file.size > 100000) throw Error();
    const c = JSON.parse(await file.text());
    if (!Agent.valid(c)) throw Error();
    if (dirty && !confirm(t("confirm"))) return;
    const clean = Agent.template(c.lang);
    for (const k of Object.keys(clean)) clean[k] = c[k];
    clean.faq = c.faq.map(({ q, a }) => ({ q, a }));
    config = clean;
    preset = -1;
    last = config.faq[0]?.q ?? "";
    dirty = true;
    lang = c.lang;
    draw();
  } catch {
    notify(t("error"));
  }
};
