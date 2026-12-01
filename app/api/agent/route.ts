import Anthropic from "@anthropic-ai/sdk";


export const maxDuration = 60; // allow up to 60s on Vercel

const client = new Anthropic();

export async function POST(req: Request) {
  const { task, code } = await req.json();

  // Safety checks
  if (code !== process.env.AGENT_ACCESS_CODE) {
    return new Response("Wrong access code", { status: 401 });
  }
  if (typeof task !== "string" || !task.trim() || task.length > 500) {
    return new Response("Task must be 1–500 characters", { status: 400 });
  }

  // Start a session with a 10-cent cap
  const session = await client.beta.sessions.create({
    agent: process.env.AGENT_ID!,
    environment_id: process.env.ENVIRONMENT_ID!,
    budget: { type: "limit", max_list_cost: { amount: "10", currency: "USD" } },
  });

  // Listen first, then send the task
  const events = await client.beta.sessions.events.stream(session.id);
  await client.beta.sessions.events.send(session.id, {
    events: [{ type: "user.message", content: [{ type: "text", text: task }] }],
  });

  // Pass Claude's output to the browser as it arrives
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const write = (s: string) => controller.enqueue(encoder.encode(s));
      try {
        loop: for await (const e of events) {
          switch (e.type) {
            case "agent.message":
              for (const b of e.content) if (b.type === "text") write(b.text);
              break;
            case "agent.tool_use":
              write(`\n[tool: ${e.name}]\n`);
              break;
            case "session.error":
              write(`\n[error: ${e.error?.message ?? "unknown"}]\n`);
              break loop;
            case "session.status_idle":
              break loop;
          }
        }
      } catch {
        write("\n[stream failed]\n");
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}