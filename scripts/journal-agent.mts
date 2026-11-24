import { query, tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";

const today = tool("today_ist", "Today's date in IST", {}, async () => ({
  content: [{ type: "text", text: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) }],
}));
const utils = createSdkMcpServer({ name: "utils", version: "1.0.0", tools: [today] });

for await (const m of query({
  prompt: "Use today_ist to get the date. Read app/journal/entries.ts and add a new entry at the end for Day 22: ‘Claude Agent SDK’, with a 2-sentence summary of what I learned (query(), built-in tools, custom tools, maxBudgetUsd). Match the existing format exactly",
  options: {
    model: "claude-haiku-5-5",
    allowedTools: ["Read", "Edit", "Glob", "mcp__utils__today_ist"],
    mcpServers: { utils },
    maxTurns: 8,
    maxBudgetUsd: 0.10,
    settingSources: [], // don't load your CLAUDE.md/settings, keeps it cheap and predictable
    permissionMode: "acceptEdits",
    cwd: process.cwd()
  },
})) {
  if (m.type === "assistant") for (const b of m.message.content) if ("name" in b) console.log("🔧", b.name);
  if (m.type === "result") console.log(m.subtype, m.subtype === "success" ? m.result : "", `$${m.total_cost_usd.toFixed(4)}`);
}