# Telegram Agent Builder

[Русский](README.ru.md) · MIT · Node.js 22+ · No package install

Create a small Telegram support agent in a local browser. Test greetings and FAQ replies, save a portable configuration and run it on your machine. Optional [API429](https://api429.com/en?utm_source=github&utm_medium=referral&utm_campaign=telegram-agent-builder&utm_content=en) integration handles questions that need a model.

![Visual editor and offline Telegram conversation preview](preview.png)

## Try it in two minutes

1. Download the repository and open `index.html` directly in your browser. Keep its sibling files together. The editor runs locally and has no credential inputs.
2. Choose **Studio**, edit the class description and click **Do I need experience?** in the preview. Change the answer and watch it update. Try an unknown question to check the default reply.
3. Pick a chat model available on your account and set the output limit. Example content is fictional. The name only affects the preview. Telegram manages the public bot identity.
4. Click **Export JSON**. Move `agent.json` beside `runner.js`. Keep it private. Reloading clears edits, so use **Open saved agent** to continue.
5. In the project folder run the offline checks.

```sh
node runner.js            # bundled example
node runner.js agent.json # your greeting, FAQ and default reply
node --test               # mocked network calls
```

The parcel desk, pottery studio and team wiki each have English and Russian templates. The language button preserves custom edits. Preview shows one exchange at a time. The editor never calls a model.

## Connect a private Telegram bot

Use a dedicated bot from [BotFather](https://t.me/BotFather) with no active webhook or other polling client. Set environment variables with a secret manager or a private local `.env` file readable only by you. Keep credentials and personal data out of the JSON, logs and Git.

| Variable | Value |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Telegram token for this bot |
| `ALLOWED_USER_IDS` | Comma-separated positive numeric Telegram user IDs, e.g. `12345,67890`. Missing IDs or wildcards stop startup. |
| `API429_API_KEY` | Required only for paid AI mode |

Run **one** command from a stable, writable folder. Omit `--env-file=.env` when the environment is already set. Stop with Ctrl+C before changing modes.

```sh
node --env-file=.env runner.js agent.json --live
```

This starts [Telegram long polling](https://core.telegram.org/bots/api#getupdates). Send `/start` from an allowed private chat. Test a saved question and a different one. The default mode uses the greeting, up to 12 saved answers and a fallback. Matching ignores case, extra whitespace and common trailing punctuation. Only fresh private text up to 1,000 UTF-16 units from the same allowed sender and chat is eligible. Groups, forwards, bots, media and messages over two minutes old are ignored.

## Optional paid answers

```sh
node --env-file=.env runner.js agent.json --live --ai
```

Only unmatched text outside slash commands triggers a request. The runner sends the latest question, instructions, FAQ and fallback to API429 via Chat Completions. Obtain consent before processing other people's messages. Treat every template field as potentially visible to recipients. AI can make mistakes. Review the knowledge base and avoid sensitive decisions.

The runner allows **20 AI attempts per process**, including failures. Restarting resets this counter. Cost depends on input, output and model pricing. The token setting limits output only. Failures and exhausted limits return your default reply. Replies are plain text, capped at 2,000 Unicode code points. There is no message history or tool execution.

## Operational limits

Use a single instance per bot. The runner records the next Telegram update number in `.offset-<bot-id>.json` before attempting a reply. Preserve this file across restarts. A failed send or crash can lose that reply. Five consecutive polling failures stop the process. Check credentials, permissions and webhook conflicts. Test changes offline before restarting.

For a Python code starter with voice input, see [telegram-bot-api429-starter](https://github.com/api429/telegram-bot-api429-starter). See also the [API429 Telegram guide](https://api429.com/en/integrations/telegram-bot?utm_source=github&utm_medium=referral&utm_campaign=telegram-agent-builder&utm_content=en).
