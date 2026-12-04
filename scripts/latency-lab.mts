import "dotenv/config";
import { measuredAsk } from "../lib/claude-metrics";
const qs = ["What is React Server Components in one line?",
            "Explain AWS Lambda cold starts.",
            "When should I use useMemo?"];
for (const effort of ["low", "medium"] as const)
  for (const q of qs) await measuredAsk(q, effort);