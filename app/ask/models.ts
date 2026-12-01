// Shared by the /ask page and /api/ask route. Prices: USD per million tokens.
// Haiku 5.5's rate applies to prompts up to 100K tokens.
export const MODELS = {
  "claude-haiku-5-5": {
    label: "Haiku 5.5 (fast, cheap)",
    inputPerM: 0.1,
    outputPerM: 0.5,
  },
  "claude-sonnet-5-5": {
    label: "Sonnet 5.5 (smarter)",
    inputPerM: 2,
    outputPerM: 10,
  },
} as const;

export type ModelId = keyof typeof MODELS;

export const DEFAULT_MODEL: ModelId = "claude-haiku-5-5";

export function isModelId(x: unknown): x is ModelId {
  return typeof x === "string" && Object.hasOwn(MODELS, x);
}
