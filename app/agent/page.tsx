"use client";
import { useState } from "react";

export default function AgentPage() {
  const [task, setTask] = useState("Write fizzbuzz.py for 1-15, run it, and show the output.");
  const [code, setCode] = useState("");
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);

  async function run() {
    setOutput("");
    setRunning(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, code }),
      });
      if (!res.ok || !res.body) {
        setOutput(await res.text());
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((o) => o + decoder.decode(value, { stream: true }));
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6 space-y-4">
      <h1 className="text-2xl font-bold">Agent runner</h1>
      <p className="text-sm text-gray-500">
        Claude runs your task in a cloud sandbox (Managed Agents). Max 10¢ per run.
      </p>
      <textarea
        className="w-full rounded border p-3 h-28"
        value={task}
        onChange={(e) => setTask(e.target.value)}
        maxLength={500}
      />
      <div className="flex gap-2">
        <input
          className="flex-1 rounded border p-2"
          type="password"
          placeholder="Access code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
          onClick={run}
          disabled={running || !task.trim()}
        >
          {running ? "Running…" : "Run"}
        </button>
      </div>
      <pre className="whitespace-pre-wrap rounded bg-gray-100 p-4 text-sm min-h-32">
        {output || "Output will appear here."}
      </pre>
    </main>
  );
}