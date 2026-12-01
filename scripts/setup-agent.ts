import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

async function main() {
  const env = await client.beta.environments.create({
    name: "journal-sandbox",
    config: { type: "cloud", networking: { type: "limited" } },
  });

  const agent = await client.beta.agents.create({
    name: "Journal task runner",
    model: "claude-haiku-4-5",
    system: "You are a concise coding assistant. Do the task in your sandbox, run code to check it works, and keep your final answer short. Do not use web search.",
    tools: [{ type: "agent_toolset_20260401" }],
  });

  console.log(`AGENT_ID=${agent.id}`);
  console.log(`ENVIRONMENT_ID=${env.id}`);
}
main();