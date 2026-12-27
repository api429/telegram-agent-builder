"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Agent = require("./agent");
const { options, eligible, bot, checkpoint } = require("./runner");

const env = {
  TELEGRAM_BOT_TOKEN: "77:mock",
  ALLOWED_USER_IDS: "7, 9",
  API429_API_KEY: "dummy",
};
const msg = {
  chat: { id: 7, type: "private" },
  from: { id: 7, is_bot: false },
  text: "An unusual question",
  date: 5000,
};
const config = Agent.template();
const ok = (body) => ({ ok: true, json: async () => body });

for (const lang of ["en", "ru"]) {
  for (let i = 0; i < 3; i++) {
    test("Round trip " + lang + " preset " + i, () => {
      const c = JSON.parse(JSON.stringify(Agent.template(lang, i)));
      assert.equal(Agent.valid(c), true);
      assert.equal(Agent.route(c, "/start ref").text, c.welcome);
      assert.equal(
        Agent.route(c, "  " + c.faq[1].q.toUpperCase() + "! ").text,
        c.faq[1].a,
      );
      assert.equal(Agent.route(c, "?").text, c.fallback);
    });
  }
}
test("Reject broken or ambiguous configuration", () => {
  const q = config.faq[0];
  for (const patch of [
    { version: 9 },
    { model: "one two" },
    { instructions: "" },
    { tokens: 0 },
    { tokens: 1201 },
    { faq: [q, { ...q, q: q.q + "!" }] },
    { faq: [{ ...q, q: "/start" }] },
    { faq: [null] },
  ]) {
    assert.equal(Agent.valid({ ...config, ...patch }), false);
  }
});
test("Require explicit positive integer user IDs and opt-in AI key", () => {
  for (const ids of [undefined, "", "*", "-9", "4,", "3e2", "9007199254740993"])
    assert.throws(() => options({ ...env, ALLOWED_USER_IDS: ids }, false));
  assert.throws(() => options({ ...env, TELEGRAM_BOT_TOKEN: "" }, false));
  assert.throws(() => options({ ...env, API429_API_KEY: "" }, true));
  assert.equal(options(env, false).key, undefined);
});
test("Restrict fresh private messages", () => {
  const { ids } = options(env, false);
  assert.ok(eligible(msg, ids, 5000));
  for (const patch of [
    { chat: { id: 7, type: "group" } },
    { from: { id: 9, is_bot: false } },
    { from: { id: 7, is_bot: true } },
    { chat: { id: 8, type: "private" }, from: { id: 8, is_bot: false } },
    { forward_origin: {} },
    { via_bot: {} },
    { date: 4800 },
    { date: 5010 },
    { text: " " },
    { text: "a".repeat(1001) },
  ])
    assert.ok(!eligible({ ...msg, ...patch }, ids, 5000));
});
test("Offline and exact matches avoid paid calls", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls++;
    throw Error();
  };
  const off = bot(config, options(env, false), fetcher);
  assert.equal(await off.reply(msg.text), config.fallback);
  const on = bot(config, options(env, true), fetcher);
  assert.equal(await on.reply(config.faq[0].q), config.faq[0].a);
  assert.equal(await on.reply("/reset"), config.fallback);
  assert.equal(calls, 0);
});
test("Send only one answer and persist the cursor before AI", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-check-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "offset");
  const calls = [];
  const runner = bot(config, options(env, true), async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(url.split("/").at(-1));
    assert.equal(opts.redirect, "error");
    if (url.includes("api.telegram.org"))
      assert.ok(!opts.headers.Authorization);
    if (url.endsWith("/getUpdates"))
      return ok({
        ok: true,
        result: [
          { update_id: 3, message: { ...msg, from: null } },
          { update_id: 4, message: msg },
        ],
      });
    if (url.endsWith("/chat/completions")) {
      assert.equal(checkpoint(file).value, 5);
      assert.equal(opts.headers.Authorization, "Bearer dummy");
      assert.equal(body.messages[1].content, msg.text);
      assert.equal(body.max_tokens, config.tokens);
      return ok({ choices: [{ message: { content: "Hello" } }] });
    }
    assert.equal(body.chat_id, 7);
    assert.equal(body.text, "Hello");
    assert.ok(body.link_preview_options.is_disabled);
    return ok({ ok: true });
  });
  await runner.poll(checkpoint(file), () => 5000);
  await runner.poll(checkpoint(file), () => 5000);
  assert.deepEqual(calls, [
    "getUpdates",
    "completions",
    "sendMessage",
    "getUpdates",
  ]);
});
test("AI attempts stop at twenty per process", async () => {
  let count = 0;
  const runner = bot(config, options(env, true), async () => {
    count++;
    return ok({ choices: [{ message: { content: "Test" } }] });
  });
  for (let i = 0; i < 20; i++)
    assert.equal(await runner.reply(msg.text), "Test");
  assert.equal(await runner.reply(msg.text), config.fallback);
  assert.equal(count, 20);
});
test("An AI failure returns the fallback and logs no raw exception", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const runner = bot(config, options(env, true), async () => {
    throw Error("private text");
  });
  assert.equal(await runner.reply(msg.text), config.fallback);
  assert.doesNotMatch(
    JSON.stringify(log.mock.calls.map((x) => x.arguments)),
    /private text/,
  );
});
