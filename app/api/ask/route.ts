import Anthropic from "@anthropic-ai/sdk";
import {
  DEFAULT_MODEL,
  MODELS,
  isModelId,
  type ModelId,
} from "../../ask/models";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

export async function POST(req: Request) {
  const body: { prompt: string; model?: unknown } = await req.json();
  const prompt = body.prompt;
  // Allowlist: unknown or missing model ids fall back to the default.
  const model: ModelId = isModelId(body.model) ? body.model : DEFAULT_MODEL;
  const { inputPerM, outputPerM } = MODELS[model];

  const stream = client.messages.stream({
    model,
    max_tokens: 1024,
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
        const { usage } = await stream.finalMessage();
        const cost =
          (usage.input_tokens * inputPerM + usage.output_tokens * outputPerM) /
          1_000_000;
        console.log(
          `[ask] model: ${model} | input: ${usage.input_tokens} | output: ${usage.output_tokens} | cost: $${cost.toFixed(6)}`,
        );
      } catch (err) {
        console.error("[ask] usage logging failed:", err);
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
