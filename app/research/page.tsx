"use client";
import { useState } from "react";

type Result = {
  answer: string;
  sources: { url: string; title: string | null }[];
  searches: number;
  fetches: number;
  stopReason: string | null;
  complete: boolean;
};

export default function ResearchPage() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function research() {
    setResult(null);
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok && !data.answer) {
        setError(data.error ?? `Request failed (${res.status})`);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6 space-y-4">
      <textarea
        className="w-full border p-2"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question that needs the web"
      />
      <button
        className="border px-4 py-2"
        onClick={research}
        disabled={loading || !question.trim()}
      >
        {loading ? "Searching…" : "Research"}
      </button>

      {error && <p className="text-red-600">{error}</p>}

      {result && (
        <section className="space-y-3">
          {!result.complete && (
            <p className="text-amber-700">
              Answer may be incomplete (stop reason: {result.stopReason}).
            </p>
          )}
          <p className="whitespace-pre-wrap">{result.answer}</p>
          {result.sources.length > 0 && (
            <ul className="list-disc pl-5">
              {result.sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:text-indigo-800"
                  >
                    {s.title ?? s.url}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-zinc-500">
            {result.searches} searches · {result.fetches} fetches
          </p>
        </section>
      )}
    </main>
  );
}
