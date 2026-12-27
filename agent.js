"use strict";
const Agent = (() => {
  const presets = {
    en: [
      [
        "Parcel desk",
        "Willow Goods",
        "Hi! I can help with shipping and returns. What would you like to know?",
        "Use brief, friendly replies. Never promise delivery dates for a specific order.",
        "Please contact our store for that detail.",
        "When will my order ship?",
        "Orders leave our workshop within two business days.",
        "Can I return an item?",
        "Unused items are eligible for return within 14 days of delivery.",
      ],
      [
        "Studio",
        "Clay Club",
        "Hello! Ask me about our pottery classes.",
        "Explain the workshop to a beginner. Never confirm bookings.",
        "Please ask the workshop host.",
        "Do I need experience?",
        "First-timers are welcome. Your instructor will guide you.",
        "What should I bring?",
        "Bring an apron. Clay and tools are included.",
      ],
      [
        "Team wiki",
        "Beacon team",
        "Welcome! Ask me how we work.",
        "Help new teammates find their way. Never ask for passwords.",
        "Ask the team lead for help.",
        "When is standup?",
        "Weekdays at 09:30 UTC.",
        "Where are the notes?",
        "Open the shared handbook and look under Weekly notes.",
      ],
    ],
    ru: [
      [
        "Магазин",
        "Лавка «Ива»",
        "Привет! Помогу с доставкой и возвратом. Что вас интересует?",
        "Отвечай дружелюбно и коротко. Не обещай дату доставки конкретного заказа.",
        "Уточните этот вопрос у сотрудника магазина.",
        "Когда отправите заказ?",
        "Отправим из мастерской в течение двух рабочих дней.",
        "Можно вернуть товар?",
        "Вернуть товар без следов использования можно в течение 14 дней после получения.",
      ],
      [
        "Студия",
        "Клуб керамики",
        "Привет! Расскажу про занятия по керамике.",
        "Объясняй простыми словами. Не подтверждай запись.",
        "Уточните у ведущего мастер-класса.",
        "Нужен ли опыт?",
        "Можно прийти в первый раз. Мастер покажет каждый шаг.",
        "Что взять с собой?",
        "Захватите фартук. Глину и инструменты выдадим.",
      ],
      [
        "Команда",
        "Команда «Маяк»",
        "Добро пожаловать! Расскажу, как у нас всё устроено.",
        "Помогай новичкам. Не спрашивай пароли.",
        "Лучше уточнить у руководителя команды.",
        "Когда планёрка?",
        "В будни в 09:30 UTC.",
        "Где найти конспекты?",
        "Откройте раздел «Итоги недели» в общем справочнике.",
      ],
    ],
  };
  function template(lang = "en", index = 0) {
    const [, name, welcome, instructions, fallback, q, a, q2, a2] =
      presets[lang][index];
    return {
      version: 1,
      lang,
      name,
      welcome,
      instructions,
      fallback,
      model: "gemini-3.8-flash",
      tokens: 250,
      faq: [
        { q, a },
        { q: q2, a: a2 },
      ],
    };
  }
  const limits = {
    name: 60,
    welcome: 500,
    instructions: 1400,
    fallback: 500,
    model: 100,
    q: 160,
    a: 700,
  };
  const normalize = (s) =>
    s
      .toLowerCase()
      .trim()
      .replace(/\s+/gu, " ")
      .replace(/[?!.,…]+$/gu, "")
      .trim();
  function valid(c) {
    const str = (o, k) =>
      typeof o?.[k] === "string" && o[k].trim() && o[k].length <= limits[k];
    return (
      c?.version === 1 &&
      ["en", "ru"].includes(c.lang) &&
      ["name", "welcome", "instructions", "fallback", "model"].every((k) =>
        str(c, k),
      ) &&
      /^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(c.model) &&
      Number.isInteger(c.tokens) &&
      c.tokens >= 50 &&
      c.tokens <= 1200 &&
      Array.isArray(c.faq) &&
      c.faq.length <= 12 &&
      c.faq.every(
        (x) =>
          str(x, "q") &&
          str(x, "a") &&
          normalize(x.q) &&
          !x.q.trim().startsWith("/"),
      ) &&
      new Set(c.faq.map((x) => normalize(x.q))).size === c.faq.length
    );
  }
  function route(c, text) {
    if (/^\/start(?:\s|$)/.test(text.trim()))
      return { kind: "welcome", text: c.welcome };
    const hit = c.faq.find((x) => normalize(x.q) === normalize(text));
    return hit
      ? { kind: "faq", text: hit.a }
      : { kind: "fallback", text: c.fallback };
  }
  return { presets, template, limits, valid, route };
})();
if (typeof module !== "undefined") module.exports = Agent;
