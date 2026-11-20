# Claude notes

One sentence per entry in `app/journal/entries.ts`.

- **Day 1: Claude models + Claude Code setup.** I learned when to pick each Claude model (Fable, Opus, Sonnet, Haiku) and set up Claude Code to build this journal app.
- **Day 2: CLAUDE.md memory files.** I added a `CLAUDE.md` that imports `AGENTS.md` with `@`, so every Claude Code session starts out knowing the project's commands and rules, and I learned that personal rules in `~/.claude` apply to all my projects.
- **Day 3: Skills and custom slash commands.** I built a `/journal-entry` skill whose frontmatter controls who can trigger it and which tools it may use, and found that `$ARGUMENTS` comes through empty if I don't pass a title.
- **Day 4: Hooks: deterministic guardrails.** I added hooks that block edits to protected files, run Prettier after every edit and alert me when Claude needs input, so those rules run every time without relying on the model.
- **Day 5: Subagents: a read-only code reviewer.** I built a `code-reviewer` subagent that can only use `Read`, `Glob` and `Grep`, so it reviews code in its own context but can't change anything.
- **Day 6: MCP servers, scopes and my first plugin.** I learned that MCP servers can be added at local, project or user scope, used the Playwright server to audit the journal on a phone-sized screen, and installed my first plugin, `commit-commands`.
- **Day 7: Headless mode and GitHub Actions.** I ran Claude Code without an interactive session using `claude -p` and set it up in GitHub Actions so that mentioning `@claude` in an issue or PR starts a run.
- **Day 8: MCP concepts.** I learned that an MCP host runs one client per server, that servers offer tools, resources and prompts, and that they connect over stdio or HTTP.
- **Day 9: Building my first MCP server.** I built a stdio MCP server called `journal` with `read_journal` and `course_day` tools, and it logs to `console.error` because anything on stdout would corrupt the protocol messages.
- **Day 10: Messages API fundamentals (TypeScript SDK).** I made my first Messages API calls, shaping replies with a system prompt, limiting their length with `max_tokens` and checking `stop_reason` to see whether a reply was cut off.
- **Day 11: Prompt engineering.** I learned that clear instructions with reasons, a few examples and XML tags get much more focused output, and that prefilling Claude's reply now returns a 400 error on newer models.
- **Day 12: Streaming Claude responses.** I streamed Claude's replies to a new `/ask` page through `app/api/ask/route.ts`, which forwards only the text deltas and aborts the request if the browser disconnects.
- **Day 13: Tool use.** I built an agent loop in which Claude asks for my `list_entries` and `get_entry` tools, my code runs them and sends back `tool_result` blocks, and the loop repeats until `stop_reason` is no longer `tool_use`.
- **Day 14: Structured Outputs with Zod.** I used Zod with the parse helper to turn Claude's responses straight into typed data, and learned to check which schema features are supported before designing around them.
- **Day 15: Vision & PDFs.** I sent images and PDFs to Claude as base64 `image` and `document` blocks placed before the prompt, and built a `/describe` page that shows a description along with its token counts.
- **Day 16: Prompt caching.** Caching three project files in the system prompt made the second call read 4,772 tokens from the cache at about a tenth of the normal input price, as long as the stable content came first.
- **Day 17: Adaptive thinking and effort.** All three effort levels got the scheduling puzzle right, but medium came out faster and cheaper than low, which showed that effort guides how much the model thinks rather than setting an exact budget.
- **Day 18: Token counting, rate limits and cost estimation.** I estimated a prompt's worst-case cost with `countTokens` before calling, compared it with the real cost from `usage`, read the rate-limit headers and added cost logging to `/ask`.
- **Day 19: Message Batches API.** I tagged all 18 journal entries in one half-price batch matched by `custom_id`, and fixed 6 empty results by raising `max_tokens` after adaptive thinking had used up the whole budget of 60.
