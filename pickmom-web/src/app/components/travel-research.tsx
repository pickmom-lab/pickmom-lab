"use client";

import { useState } from "react";

export default function TravelResearch({ query, label }: { query: string; label: string }) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ memo: string; sources: { url: string; title: string }[] } | null>(null);
  const research = async () => {
    setRunning(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/openai/travel-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "웹 조사를 완료하지 못했어요.");
      setResult(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "웹 조사를 완료하지 못했어요.");
    } finally {
      setRunning(false);
    }
  };

  return <div className="space-y-2 text-xs">
    <button type="button" onClick={() => void research()} disabled={running || !query.trim()} className="rounded-lg border px-3 py-2 text-[#665174] disabled:opacity-40">{running ? "웹 출처를 찾고 있어요…" : label}</button>
    {error && <p role="alert" className="text-rose-700">{error}</p>}
    {result && <div className="space-y-2 rounded-xl bg-[#F8F5FA] p-3">
      <p>조사 후보를 원문에서 확인한 뒤 사용할 내용을 입력해 주세요.</p>
      <p className="whitespace-pre-wrap leading-6">{result.memo}</p>
      <ul className="list-disc space-y-1 pl-4">{result.sources.map(({ url, title }) => <li key={url}><a className="underline" href={url} target="_blank" rel="noreferrer">{title}</a></li>)}</ul>
    </div>}
  </div>;
}
