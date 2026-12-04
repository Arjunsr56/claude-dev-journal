import Anthropic from "@anthropic-ai/sdk";
import { MODELS, type ModelId } from "../../ask/models";
import { ASK_SYSTEM } from "@/lib/ask-prompt";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

// Pinned: the route always uses Haiku 5.5, whatever model the client sends.
const MODEL: ModelId = "claude-haiku-5-5";
const MAX_TOKENS = 400;
// USD per million tokens. These Haiku 5.5 rates cover prompts up to 100K tokens.
const { inputPerM, outputPerM } = MODELS[MODEL];

export async function POST(req: Request) {
  const body: { prompt: string } = await req.json();
  const prompt = body.prompt;

  const t0 = performance.now();
  let ttftMs: number | null = null;

  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: ASK_SYSTEM,
    messages: [{ role: "user", content: prompt }],
  });

  const encoder = new TextEncoder();
  const responseBody = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            if (ttftMs === null) ttftMs = performance.now() - t0;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
        return;
      }

      // Logging only: runs after the client's stream is closed, so it can't
      // change or delay the response.
      try {
        const msg = await stream.finalMessage();
        const totalMs = performance.now() - t0;
        const { input_tokens, output_tokens } = msg.usage;
        const cost =
          (input_tokens * inputPerM + output_tokens * outputPerM) / 1_000_000;
        console.log(
          `[ask] model: ${MODEL} | ttft: ${ttftMs === null ? "n/a" : Math.round(ttftMs)}ms` +
            ` | total: ${Math.round(totalMs)}ms | input: ${input_tokens}` +
            ` | output: ${output_tokens} | stop: ${msg.stop_reason}` +
            ` | cost: $${cost.toFixed(6)}`,
        );
      } catch (err) {
        console.error("[ask] metrics logging failed:", err);
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(responseBody, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
