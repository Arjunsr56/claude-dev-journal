import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from .env.local

async function main() {
  // 1. Create the cloud computer settings (the "environment")
  const env = await client.beta.environments.create({
    name: "journal-sandbox",
    config: { type: "cloud", networking: { type: "limited" } },
  });

  // 2. Describe the agent: which model, what personality, which tools
  const agent = await client.beta.agents.create({
    name: "Journal helper",
    model: "claude-haiku-4-5",
    system: "You are a concise coding assistant.",
    tools: [{ type: "agent_toolset_20260401" }],
  });

  // 3. Start a session = agent + cloud computer, with a 25-cent spending cap
  const session = await client.beta.sessions.create({
    agent: agent.id,
    environment_id: env.id,
    budget: { type: "limit", max_list_cost: { amount: "25", currency: "USD" } },
  });

  // 4. Start listening first, then send the task
  const stream = await client.beta.sessions.events.stream(session.id);
  await client.beta.sessions.events.send(session.id, {
    events: [{
      type: "user.message",
      content: [{ type: "text", text: "Write fizzbuzz.py for 1-15, run it with bash, and show me the output." }],
    }],
  });

  // 5. Print what Claude says and does, and stop when it's finished
  loop: for await (const e of stream) {
    if (e.type === "agent.message") {
      for (const b of e.content) if (b.type === "text") process.stdout.write(b.text);
    }
    if (e.type === "agent.tool_use") console.log(`\n[tool: ${e.name}]`);
    if (e.type === "session.status_idle" || e.type === "session.error") break loop;
  }
  console.log("\n\nDone. Session ID:", session.id);
}

main();