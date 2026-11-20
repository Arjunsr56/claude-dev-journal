import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const MAX_ROUNDS = 3; // each pause_turn resume is one more round

type Source = { url: string; title: string | null };

export async function POST(req: Request) {
  const { question } = await req.json();
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: question },
  ];

  // A resumed turn only returns the new blocks, so keep every round's blocks.
  const blocks: Anthropic.ContentBlock[] = [];
  let searches = 0;
  let fetches = 0;
  let stopReason: Anthropic.StopReason | null = null;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const res = await client.messages.create({
      model: "claude-haiku-5-5",
      // Adaptive thinking is on by default and counts toward this limit.
      max_tokens: 2000,
      system: "Answer in under 120 words. Cite sources.",
      messages,
      tools: [
        { type: "web_search_20250305", name: "web_search", max_uses: 2 },
        {
          type: "web_fetch_20250910",
          name: "web_fetch",
          max_uses: 1,
          max_content_tokens: 5000,
          citations: { enabled: true },
        },
      ],
    });

    blocks.push(...res.content);
    searches += res.usage.server_tool_use?.web_search_requests ?? 0;
    fetches += res.usage.server_tool_use?.web_fetch_requests ?? 0;
    stopReason = res.stop_reason;

    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }

  const answer = blocks
    .flatMap((b) => (b.type === "text" ? [b.text] : []))
    .join("");

  const sources = new Map<string, Source>();
  // Search results are cited by URL.
  for (const b of blocks) {
    if (b.type !== "text") continue;
    for (const c of b.citations ?? []) {
      if (c.type === "web_search_result_location") {
        sources.set(c.url, { url: c.url, title: c.title });
      }
    }
  }
  // Fetched pages are cited by character range (char_location), which carries
  // no URL, so take the URL from each successful fetch result instead.
  for (const b of blocks) {
    if (
      b.type === "web_fetch_tool_result" &&
      b.content.type === "web_fetch_result"
    ) {
      sources.set(b.content.url, {
        url: b.content.url,
        title: b.content.content.title,
      });
    }
  }

  // end_turn is the only complete answer. Anything else (max_tokens, refusal,
  // or still paused after MAX_ROUNDS) is flagged so it can't pass silently.
  const complete = stopReason === "end_turn";
  if (!complete) {
    console.warn(`[research] incomplete answer, stop_reason: ${stopReason}`);
  }

  return Response.json(
    {
      answer,
      sources: [...sources.values()],
      searches,
      fetches,
      stopReason,
      complete,
    },
    { status: complete || answer ? 200 : 502 },
  );
}
