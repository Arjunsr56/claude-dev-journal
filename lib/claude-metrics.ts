// lib/claude-metrics.ts
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();
const PRICE = { in: 0.10 / 1e6, out: 0.50 / 1e6 }; // Haiku 5.5, <100K-token prompts

export async function measuredAsk(question: string, effort: "low" | "medium") {
  const t0 = performance.now();
  let ttft = 0;
  const stream = client.messages.stream({
    model: "claude-haiku-5-5",
    max_tokens: 300,
    output_config: { effort },
    system: "Answer in at most 3 sentences.",
    messages: [{ role: "user", content: question }],
  });
  stream.on("text", () => { if (!ttft) ttft = performance.now() - t0; });
  const msg = await stream.finalMessage();
  const total = performance.now() - t0;
  const u = msg.usage;
  const cost = u.input_tokens * PRICE.in + u.output_tokens * PRICE.out;
  console.log({ effort, ttftMs: Math.round(ttft), totalMs: Math.round(total),
    in: u.input_tokens, out: u.output_tokens, stop: msg.stop_reason,
    costUSD: cost.toFixed(6) });
  return msg;
}