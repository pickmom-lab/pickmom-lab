"use client";

import { useState } from "react";

type AutocompleteResult = {
  query: string;
  source: string;
  fetchedAt: string;
  suggestions: string[];
};

type BlogCheck = {
  total: number;
  loading: boolean;
  error?: string;
};

export default function NaverAutocompletePage() {
  const [keyword, setKeyword] = useState("텀블러");
  const [result, setResult] = useState<AutocompleteResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [blogChecks, setBlogChecks] = useState<Record<string, BlogCheck>>({});
  const [copied, setCopied] = useState("");

  async function search(value = keyword) {
    const query = value.trim();
    if (query.length < 2) {
      setError("키워드를 두 글자 이상 입력해 주세요.");
      return;
    }

    setKeyword(query);
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`/api/naver/autocomplete?query=${encodeURIComponent(query)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "자동완성 검색에 실패했습니다.");
      setResult(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "자동완성 검색 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function checkBlogCount(value: string) {
    setBlogChecks((previous) => ({ ...previous, [value]: { total: 0, loading: true } }));
    try {
      const response = await fetch(`/api/naver/blog-search?query=${encodeURIComponent(value)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "블로그 문서 수를 불러오지 못했습니다.");
      setBlogChecks((previous) => ({ ...previous, [value]: { total: Number(data.total ?? 0), loading: false } }));
    } catch (reason) {
      setBlogChecks((previous) => ({
        ...previous,
        [value]: { total: 0, loading: false, error: reason instanceof Error ? reason.message : "조회 실패" },
      }));
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(""), 1400);
    } catch {
      setError("복사할 수 없어요. 키워드를 직접 선택해 복사해 주세요.");
    }
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
  }

  return (
    <main className="min-h-screen bg-[#F7F6F4] text-[#29252D]">
      <div className="mx-auto max-w-5xl px-4 pb-12 pt-5 sm:px-6 md:pt-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <a href="/life-keywords" className="text-sm font-semibold text-[#71558A] hover:underline">← 키워드 연구소</a>
          <span className="rounded-full border border-[#E7DFEA] bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[.12em] text-[#806B8E]">PICKMOM LIFE</span>
        </div>

        <section className="rounded-[28px] bg-[#665174] px-5 py-7 text-white sm:px-8 sm:py-9">
          <p className="text-[10px] font-semibold tracking-[.22em] text-[#DCCFE5]">KEYWORD DISCOVERY</p>
          <h1 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">네이버 자동완성 키워드</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#E8DFEC]">
            네이버 검색창에 키워드를 입력했을 때 제안되는 표현을 확인하고, 관심 있는 후보를 다시 검색해 구체적인 키워드로 확장해요.
          </p>
        </section>

        <section className="mt-6 rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
          <form onSubmit={(event) => { event.preventDefault(); search(); }} className="flex flex-col gap-2 sm:flex-row">
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="예: 텀블러, 러닝, 어린이집"
              maxLength={60}
              className="min-w-0 flex-1 rounded-xl border border-[#E6E0E8] px-4 py-3.5 text-sm outline-none focus:border-[#80678F]"
            />
            <button type="submit" disabled={loading || keyword.trim().length < 2} className="rounded-xl bg-[#665174] px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-40">
              {loading ? "불러오는 중…" : "자동완성 보기"}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {["텀블러", "러닝", "어린이집", "아이와 겨울여행"].map((item) => (
              <button key={item} onClick={() => { setKeyword(item); search(item); }} className="rounded-full border border-[#EAE6E8] px-3 py-1.5 text-xs text-[#817787] hover:bg-[#FAF8FB]">
                {item}
              </button>
            ))}
          </div>
          {error && <p role="status" className="mt-4 rounded-xl bg-[#FFF7F1] px-4 py-3 text-xs text-[#956B4B]">{error}</p>}
        </section>

        <section className="mt-6 rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">자동완성 후보</h2>
              <p className="mt-1 text-xs text-[#918995]">{result ? `“${result.query}” 검색창 자동완성 결과` : "키워드를 입력하고 자동완성 보기를 눌러주세요."}</p>
            </div>
            {result && <span className="rounded-full bg-[#F5F1F6] px-3 py-1.5 text-[10px] text-[#715B80]">{result.suggestions.length}개 후보</span>}
          </div>

          {loading && <div className="mt-5 rounded-xl bg-[#FAF8FB] p-8 text-center text-sm text-[#817787]">네이버 자동완성 후보를 확인하고 있어요.</div>}
          {!loading && result && result.suggestions.length === 0 && <div className="mt-5 rounded-xl border border-dashed border-[#DED6E3] p-8 text-center text-sm text-[#817787]">표시할 자동완성 후보가 없어요. 다른 키워드로 시도해 주세요.</div>}
          {!loading && result && result.suggestions.length > 0 && (
            <div className="mt-5 space-y-3">
              {result.suggestions.map((item, index) => {
                const check = blogChecks[item];
                const isExpanded = expanded.includes(item);
                return (
                  <div key={item} className="rounded-xl border border-[#F0ECF1] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5F1F6] text-xs font-semibold text-[#71558A]">{index + 1}</span>
                        <p className="min-w-0 break-words text-sm font-medium text-[#51445A]">{item}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        <button onClick={() => copy(item)} className="rounded-lg border border-[#E6E0E8] px-3 py-2 text-[11px] text-[#665174]">{copied === item ? "복사 완료" : "복사"}</button>
                        <button onClick={() => { setKeyword(item); search(item); }} className="rounded-lg bg-[#665174] px-3 py-2 text-[11px] font-semibold text-white">이 키워드 더 탐색</button>
                        <button onClick={() => check ? setBlogChecks((previous) => { const next = { ...previous }; delete next[item]; return next; }) : checkBlogCount(item)} className="rounded-lg border border-[#E6E0E8] px-3 py-2 text-[11px] text-[#665174]">
                          {check ? "문서 수 숨기기" : "블로그 문서 수 확인"}
                        </button>
                      </div>
                    </div>
                    {check && <div className="mt-3 rounded-lg bg-[#FAF8FB] px-3 py-2 text-xs text-[#817787]">{check.loading ? "블로그 문서 수 확인 중…" : check.error ? check.error : <>네이버 블로그 검색 문서 수 <b className="text-[#665174]">{check.total.toLocaleString("ko-KR")}건</b></>}</div>}
                  </div>
                );
              })}
            </div>
          )}
          {result && <p className="mt-5 text-[10px] text-[#A49AA9]">확인 시각: {formatDate(result.fetchedAt)} · 후보 순서는 네이버 자동완성 응답 순서이며 검색량이나 판매 순위가 아닙니다.</p>}
        </section>

        <section className="mt-6 rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
          <h2 className="font-semibold">이 결과를 읽을 때 주의할 점</h2>
          <ul className="mt-3 space-y-2 text-xs leading-5 text-[#817787]">
            <li>· 자동완성은 네이버 검색창에서 제안하는 표현으로, 월간 검색량 자체를 뜻하지 않아요.</li>
            <li>· 노출되는 후보는 검색 이용 행태 등에 따라 달라질 수 있어요.</li>
            <li>· 블로그 문서 수는 별도 참고 지표이며 실제 검색 수요나 경쟁도를 그대로 나타내지 않아요.</li>
            <li>· 현재는 검색할 때마다 실시간으로 조회하며, 후보 목록을 서버에 저장하지 않아요.</li>
          </ul>
        </section>

        <footer className="mt-10 border-t border-[#EAE6E8] pt-5 text-center text-[10px] tracking-[.16em] text-[#B0A8B2]">PICKMOM LIFE · FIND WHAT MATTERS</footer>
      </div>
    </main>
  );
}
