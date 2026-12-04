import Anthropic from "@anthropic-ai/sdk";
import { entries } from "@/app/journal/entries";

const client = new Anthropic();

// Common words that appear everywhere and don't help find the right entry
const STOP = new Set([
  "what", "did", "learn", "learned", "about", "how", "the", "and",
  "this", "that", "with", "for", "you", "my", "does", "was", "are",
]);

function retrieve(q: string, k = 3) {
  const words = q
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

  return entries
    .map((e) => {
      const text = `${e.title} ${e.note}`.toLowerCase();
      const titleText = e.title.toLowerCase();
      // +1 if the word is in the entry, +2 more if it's in the title
      const score = words.reduce(
        (s, w) => s + (text.includes(w) ? 1 : 0) + (titleText.includes(w) ? 2 : 0),
        0,
      );
      return { e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.e);
}

export async function POST(req: Request) {
  const { question } = await req.json();
  const hits = retrieve(question);

  const msg = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 1000,
    output_config: { effort: "low" },
    system:
      "Answer only from the provided journal entries. If they don't contain the answer, say so.",
    messages: [
      {
        role: "user",
        content: [
          ...hits.map((e) => ({
            type: "search_result" as const,
            source: `journal://day-${e.day}`,
            title: `Day ${e.day}: ${e.title}`,
            content: [{ type: "text" as const, text: e.note }],
            citations: { enabled: true },
          })),
          { type: "text" as const, text: question },
        ],
      },
    ],
  });
  const answer = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => ({
      text: b.text,
      sources: (b.citations ?? [])
        .filter((c) => c.type === "search_result_location")
        .map((c) => ({ source: c.source, quote: c.cited_text })),
    }));

   return Response.json({
    usedEntries: hits.map((e) => e.day),
    stopReason: msg.stop_reason,
    answer,
  });
}