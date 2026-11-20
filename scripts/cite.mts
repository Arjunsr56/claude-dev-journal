import Anthropic, { toFile } from "@anthropic-ai/sdk";
import fs from "node:fs";

const client = new Anthropic();

// 1. Upload once (free)
const uploaded = await client.files.upload({
  file: await toFile(fs.createReadStream("notes/claude-notes.md"),
    "claude-notes.md", { type: "text/plain" }),
});
console.log("file_id:", uploaded.id);

// 2. Ask a question, with citations on
const msg = await client.messages.create({
  model: "claude-haiku-5-5",
  max_tokens: 1000,
  messages: [{
    role: "user",
    content: [
      { type: "document", source: { type: "file", file_id: uploaded.id },
        title: "My Claude notes", citations: { enabled: true } },
      { type: "text", text: "In 3 short bullets, what have I learned about Claude Code? Cite my notes." },
    ],
  }],
});

// 3. Print the answer with its sources
for (const b of msg.content) {
  if (b.type !== "text") continue;
  process.stdout.write(b.text);
  for (const c of b.citations ?? []) {
    if (c.type === "char_location")
      process.stdout.write(` [“${c.cited_text.trim()}” @${c.start_char_index}-${c.end_char_index}]`);
  }
}
console.log("\nusage:", msg.usage);

// 4. Tidy up
await client.files.delete(uploaded.id);