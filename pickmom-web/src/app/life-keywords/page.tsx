"use client";

import { useMemo, useState } from "react";

type Series = {
  id: string;
  title: string;
  subtitle: string;
  keywords: string[];
  accent: string;
};

type BlogItem = {
  title: string;
  link: string;
  description: string;
  bloggerName: string;
  postDate: string;
};

type KeywordResult = {
  keyword: string;
  total: number | null;
  items: BlogItem[];
  error?: string;
};

const series: Series[] = [
  {
    id: "new-work",
    title: "엄마의 새로운 일 만들기",
    subtitle: "AI · 부업 탐색 · 1인 브랜드 · 커리어",
    keywords: ["엄마 부업", "AI 콘텐츠 제작", "1인 창업", "퍼스널 브랜딩", "블로그 수익화", "인스타그램 수익화"],
    accent: "bg-[#F2ECF7] text-[#71558A]",
  },
  {
    id: "family-travel",
    title: "아이와 직접 경험한 곳들",
    subtitle: "가족여행 · 호텔 · 체험 · 나들이",
    keywords: ["아이와 겨울여행", "키즈호텔", "아이랑 호캉스", "가족여행 추천", "서울 아이와 가볼만한곳", "키즈풀빌라"],
    accent: "bg-[#EAF3F0] text-[#4C7969]",
  },
  {
    id: "smart-shopping",
    title: "엄마의 소비 실험",
    subtitle: "리빙 · 제품 비교 · 재구매 · 생활비",
    keywords: ["살림템 추천", "육아템 추천", "생활용품 추천", "가성비 제품", "재구매템", "집꾸미기"],
    accent: "bg-[#F8F0E8] text-[#9A7047]",
  },
  {
    id: "kids-learning",
    title: "아이의 배움 관찰일지",
    subtitle: "초1 준비 · 영어 · 독서 · 수학",
    keywords: ["초1 준비", "초등학교 입학 준비", "영어유치원", "영어 글쓰기", "초등 영어", "엄마표 학습"],
    accent: "bg-[#EEF0FA] text-[#5F6B9A]",
  },
  {
    id: "mom-growth",
    title: "엄마도 성장 중",
    subtitle: "자기계발 · 엄마의 커리어 · 새로운 도전",
    keywords: ["엄마 자기계발", "엄마의 커리어", "육아와 자기계발", "경력단절 여성", "시간관리", "새로운 도전"],
    accent: "bg-[#F8EBEF] text-[#9A6274]",
  },
];

const suffixes = ["추천", "후기", "비교", "가격", "방법"];
const initialKeyword = "초1 준비";

function cleanText(value: string) {
  return value.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

export default function LifeKeywordLabPage() {
  const [activeSeries, setActiveSeries] = useState("kids-learning");
  const [keyword, setKeyword] = useState(initialKeyword);
  const [results, setResults] = useState<KeywordResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedKeyword, setSelectedKeyword] = useState(initialKeyword);
  const [saved, setSaved] = useState<string[]>([]);
  const [copied, setCopied] = useState("");

  const currentSeries = series.find((item) => item.id === activeSeries) ?? series[0];
  const candidates = useMemo(() => {
    const base = keyword.trim();
    if (!base) return [];
    return Array.from(new Set([base, ...suffixes.map((suffix) => `${base} ${suffix}`)]));
  }, [keyword]);

  async function searchKeywords(value = keyword) {
    const base = value.trim();
    if (!base) return;
    const words = Array.from(new Set([base, ...suffixes.map((suffix) => `${base} ${suffix}`)]));
    setLoading(true);
    setError("");
    setResults([]);
    setSelectedKeyword(base);

    const responses = await Promise.all(
      words.map(async (word): Promise<KeywordResult> => {
        try {
          const response = await fetch(`/api/naver/blog-search?query=${encodeURIComponent(word)}`, { cache: "no-store" });
          const data = await response.json();
          if (!response.ok) throw new Error(data?.error || "검색 요청에 실패했습니다.");
          return {
            keyword: word,
            total: Number(data.total ?? 0),
            items: (data.items ?? []).slice(0, 3).map((item: BlogItem) => ({
              ...item,
              title: cleanText(item.title ?? ""),
              description: cleanText(item.description ?? ""),
            })),
          };
        } catch (reason) {
          return { keyword: word, total: null, items: [], error: reason instanceof Error ? reason.message : "검색 중 오류가 발생했습니다." };
        }
      })
    );

    setResults(responses);
    if (responses.every((item) => item.total === null)) {
      setError("네이버 블로그 검색에 연결하지 못했어요. NAVER_CLIENT_ID와 NAVER_CLIENT_SECRET 환경변수를 확인해 주세요.");
    } else if (responses.some((item) => item.total === null)) {
      setError("일부 키워드의 검색 결과를 불러오지 못했어요.");
    }
    setLoading(false);
  }

  function toggleSaved(value: string) {
    setSaved((previous) => previous.includes(value) ? previous.filter((item) => item !== value) : [...previous, value]);
  }

  async function copyKeyword(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setError("복사 기능을 사용할 수 없어요. 키워드를 직접 선택해 복사해 주세요.");
    }
  }

  const validResults = results.filter((item) => item.total !== null);
  const sortedResults = [...validResults].sort((a, b) => (a.total ?? 0) - (b.total ?? 0));

  return (
    <main className="min-h-screen bg-[#F7F6F4] text-[#29252D]">
      <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-5 sm:px-6 md:px-10 md:pt-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="text-sm font-semibold text-[#71558A] hover:underline">← PICKMOM LAB 작업 공간</a>
          <span className="rounded-full border border-[#E7DFEA] bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[.12em] text-[#806B8E]">PICKMOM LIFE</span>
        </div>

        <section className="overflow-hidden rounded-[28px] bg-[#665174] px-5 py-7 text-white sm:px-8 sm:py-9">
          <p className="text-[10px] font-semibold tracking-[.22em] text-[#DCCFE5]">CONTENT DISCOVERY WORKSPACE</p>
          <div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">PICKMOM LIFE<br />키워드 연구소</h1>
              <p className="mt-3 text-sm leading-6 text-[#E8DFEC]">검색되는 관심사를 찾고, 엄마의 실제 경험과 연결해 다음 콘텐츠 주제를 발굴해요.</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-[#E8DFEC]">
              <div className="rounded-xl bg-white/10 px-3 py-3"><b className="block text-lg text-white">05</b>콘텐츠 시리즈</div>
              <div className="rounded-xl bg-white/10 px-3 py-3"><b className="block text-lg text-white">90</b>일 실행 계획</div>
              <div className="rounded-xl bg-white/10 px-3 py-3"><b className="block text-lg text-white">01</b>주제 발굴</div>
            </div>
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="text-lg font-semibold">콘텐츠 시리즈 선택</h2><p className="mt-1 text-xs text-[#918995]">선택한 시리즈에 맞는 기본 키워드를 불러옵니다.</p></div>
            <span className="text-[10px] text-[#A49AA9]">PICKMOM LIFE 5 SERIES</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {series.map((item, index) => (
              <button key={item.id} onClick={() => { setActiveSeries(item.id); setKeyword(item.keywords[0]); setResults([]); setError(""); setSelectedKeyword(item.keywords[0]); }} className={`rounded-2xl border p-4 text-left transition ${activeSeries === item.id ? "border-[#80678F] bg-white shadow-sm ring-1 ring-[#80678F]/20" : "border-[#ECE8EA] bg-white hover:border-[#C9B9D2]"}`}>
                <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${item.accent}`}>SERIES 0{index + 1}</span>
                <span className="mt-3 block text-sm font-semibold leading-5">{item.title}</span>
                <span className="mt-2 block text-[10px] leading-4 text-[#918995]">{item.subtitle}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#E5DCEB] bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
          <div>
            <p className="text-xs font-semibold text-[#71558A]">NEW · NAVER AUTOCOMPLETE</p>
            <h2 className="mt-1 font-semibold">네이버 자동완성 키워드 찾기</h2>
            <p className="mt-1 text-xs leading-5 text-[#918995]">검색창에 실제로 제안되는 표현을 확인하고, 후보를 다시 탐색해 키워드를 확장해요.</p>
          </div>
          <a href="/life-keywords/autocomplete" className="mt-4 inline-flex shrink-0 items-center justify-center rounded-xl bg-[#665174] px-5 py-3 text-xs font-semibold text-white sm:mt-0">자동완성 키워드 찾기 →</a>
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="font-semibold">키워드 검색</h2><p className="mt-1 text-xs text-[#918995]">{currentSeries.title} · 검색어를 직접 입력하거나 추천어를 선택하세요.</p></div>
              <span className="rounded-full bg-[#F5F1F6] px-3 py-1 text-[10px] text-[#715B80]">네이버 블로그 검색</span>
            </div>
            <form onSubmit={(event) => { event.preventDefault(); searchKeywords(); }} className="mt-5 flex flex-col gap-2 sm:flex-row">
              <input value={keyword} onChange={(event) => { setKeyword(event.target.value); setResults([]); setError(""); }} placeholder="예: 아이와 겨울여행, 초1 준비, 엄마 부업" className="min-w-0 flex-1 rounded-xl border border-[#E6E0E8] px-4 py-3.5 text-sm outline-none focus:border-[#80678F]" />
              <button type="submit" disabled={!keyword.trim() || loading} className="rounded-xl bg-[#665174] px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-40">{loading ? "검색 중…" : "키워드 검색"}</button>
            </form>
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold text-[#665174]">이 시리즈의 추천 검색어</p>
              <div className="flex flex-wrap gap-2">
                {currentSeries.keywords.map((word) => <button key={word} onClick={() => { setKeyword(word); setResults([]); setSelectedKeyword(word); }} className={`rounded-full border px-3 py-2 text-xs transition ${keyword === word ? "border-[#80678F] bg-[#F5F1F6] text-[#665174]" : "border-[#EAE6E8] text-[#817787] hover:bg-[#FAF8FB]"}`}>{word}</button>)}
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-[#FAF8FB] p-4">
              <p className="text-xs font-semibold text-[#665174]">검색 데이터 안내</p>
              <p className="mt-1 text-xs leading-5 text-[#817787]">현재 연결된 네이버 블로그 검색 API로 검색 문서 수와 최신 검색 결과 일부를 확인합니다. 검색량 추이와 쇼핑 인사이트는 별도 API 연동 전이므로 수치로 표시하지 않습니다.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
            <h2 className="font-semibold">검색 결과 읽는 기준</h2>
            <p className="mt-1 text-xs text-[#918995]">검색 결과를 콘텐츠 기획으로 바꿀 때 확인할 항목이에요.</p>
            <div className="mt-5 space-y-4">
              <div className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2ECF7] text-xs font-semibold text-[#71558A]">01</span><div><p className="text-sm font-medium">검색 문서 수 비교</p><p className="mt-1 text-xs leading-5 text-[#918995]">키워드별 블로그 문서 수를 비교해 콘텐츠 경쟁의 참고 지표로 활용해요. 검색량과 동일한 값은 아니에요.</p></div></div>
              <div className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF3F0] text-xs font-semibold text-[#4C7969]">02</span><div><p className="text-sm font-medium">검색 결과의 질문 확인</p><p className="mt-1 text-xs leading-5 text-[#918995]">상위 글 제목과 설명에서 사람들이 궁금해하는 세부 질문을 찾아요.</p></div></div>
              <div className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8F0E8] text-xs font-semibold text-[#9A7047]">03</span><div><p className="text-sm font-medium">내 경험과 연결</p><p className="mt-1 text-xs leading-5 text-[#918995]">직접 경험한 내용과 추가로 조사해야 할 사실을 나눠서 콘텐츠를 기획해요.</p></div></div>
              <div className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF0FA] text-xs font-semibold text-[#5F6B9A]">04</span><div><p className="text-sm font-medium">형식과 발행 계획 선택</p><p className="mt-1 text-xs leading-5 text-[#918995]">릴스·캐러셀·인스타툰·블로그 중 적합한 형식으로 연결해요.</p></div></div>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="font-semibold">키워드 분석 결과</h2><p className="mt-1 text-xs text-[#918995]">입력한 키워드와 확장 검색어의 블로그 문서 수를 비교합니다.</p></div>
            {results.length > 0 && <span className="text-[10px] text-[#A49AA9]">검색어 {results.length}개</span>}
          </div>
          {loading && <div className="mt-5 rounded-xl bg-[#FAF8FB] p-8 text-center text-sm text-[#817787]">네이버 블로그 검색 결과를 불러오고 있어요.</div>}
          {!loading && results.length === 0 && <div className="mt-5 rounded-xl border border-dashed border-[#DED6E3] p-8 text-center"><p className="text-sm font-medium text-[#665174]">아직 검색 결과가 없어요.</p><p className="mt-1 text-xs text-[#A49AA9]">시리즈와 키워드를 선택한 뒤 검색해 주세요.</p></div>}
          {!loading && results.length > 0 && (
            <>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="bg-[#FAF9FA] text-[#918995]"><tr><th className="rounded-l-lg px-3 py-3">키워드</th><th className="px-3 py-3 text-right">블로그 문서 수</th><th className="px-3 py-3 text-right">콘텐츠 작업</th><th className="rounded-r-lg px-3 py-3 text-right">선택</th></tr></thead>
                  <tbody>{sortedResults.map((item) => <tr key={item.keyword} className="border-b border-[#F1EEF0] last:border-0"><td className="px-3 py-3 font-medium text-[#51445A]">{item.keyword}</td><td className="px-3 py-3 text-right tabular-nums">{item.total?.toLocaleString("ko-KR") ?? "조회 실패"}</td><td className="px-3 py-3 text-right"><button onClick={() => copyKeyword(item.keyword)} className="rounded-lg border px-2.5 py-1.5 text-[10px] text-[#665174]">{copied === item.keyword ? "복사 완료" : "키워드 복사"}</button></td><td className="px-3 py-3 text-right"><button onClick={() => setSelectedKeyword(item.keyword)} className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold ${selectedKeyword === item.keyword ? "bg-[#665174] text-white" : "border border-[#E6E0E8] text-[#665174]"}`}>{selectedKeyword === item.keyword ? "선택됨" : "선택"}</button></td></tr>)}</tbody>
                </table>
              </div>
              {error && <p role="status" className="mt-4 rounded-xl bg-[#FFF7F1] px-4 py-3 text-xs text-[#956B4B]">{error}</p>}
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {results.filter((item) => item.items.length > 0).map((item) => <div key={item.keyword} className="rounded-xl border border-[#F0ECF1] p-4"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{item.keyword}</h3><span className="text-[10px] text-[#A49AA9]">{item.total?.toLocaleString("ko-KR")}건</span></div><div className="space-y-3">{item.items.map((post, index) => <a key={post.link || index} href={post.link} target="_blank" rel="noreferrer" className="block border-t border-[#F2EFF3] pt-3 first:border-0 first:pt-0"><p className="text-xs font-medium leading-5 text-[#665174] hover:underline">{post.title}</p><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-[#918995]">{post.description}</p><span className="mt-1 block text-[10px] text-[#B0A8B2]">{post.bloggerName}{post.postDate ? ` · ${post.postDate}` : ""}</span></a>)}</div><a href={`https://search.naver.com/search.naver?where=blog&query=${encodeURIComponent(item.keyword)}`} target="_blank" rel="noreferrer" className="mt-3 inline-block text-[10px] font-semibold text-[#80678F]">네이버 블로그 더 보기 ↗</a></div>)}
              </div>
              <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-[#F8F5F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="text-xs font-semibold text-[#665174]">선택한 콘텐츠 키워드</p><p className="mt-1 truncate text-sm text-[#51445A]">{selectedKeyword || "키워드를 선택해 주세요."}</p></div>
                <a href={selectedKeyword ? `/?topic=${encodeURIComponent(selectedKeyword)}&keyword=${encodeURIComponent(selectedKeyword)}` : "#"} onClick={(event) => { if (!selectedKeyword) event.preventDefault(); }} className={`shrink-0 rounded-xl px-5 py-3 text-center text-xs font-semibold ${selectedKeyword ? "bg-[#665174] text-white" : "cursor-not-allowed bg-[#D4CDD8] text-white"}`}>기존 글쓰기 화면으로 이동 →</a>
              </div>
            </>
          )}
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
            <h2 className="font-semibold">이번 주 콘텐츠 발굴 메모</h2>
            <p className="mt-1 text-xs text-[#918995]">검색 결과에서 발견한 주제를 직접 저장해 두세요.</p>
            <div className="mt-4 flex flex-wrap gap-2">{candidates.map((item) => <button key={item} onClick={() => toggleSaved(item)} className={`rounded-full border px-3 py-2 text-xs ${saved.includes(item) ? "border-[#80678F] bg-[#F5F1F6] text-[#665174]" : "border-[#EAE6E8] text-[#817787]"}`}>{saved.includes(item) ? "✓ " : "+ "}{item}</button>)}</div>
            <p className="mt-3 text-[10px] text-[#A49AA9]">현재 저장 목록은 이 화면을 열어 둔 동안 유지됩니다.</p>
          </div>
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-5 sm:p-6">
            <h2 className="font-semibold">아직 연결하지 않은 데이터</h2>
            <div className="mt-4 space-y-3">
              <div className="flex items-start justify-between gap-3 border-b border-[#F1EEF0] pb-3"><div><p className="text-sm font-medium">네이버 검색어 트렌드</p><p className="mt-1 text-xs text-[#918995]">검색 관심도 추이와 기간별 상승 키워드</p></div><span className="shrink-0 rounded-full bg-[#FFF4E8] px-2.5 py-1 text-[10px] text-[#9B7042]">미연결</span></div>
              <div className="flex items-start justify-between gap-3 border-b border-[#F1EEF0] pb-3"><div><p className="text-sm font-medium">네이버 쇼핑 인사이트</p><p className="mt-1 text-xs text-[#918995]">상품 카테고리별 클릭 추이와 소비 관심사</p></div><span className="shrink-0 rounded-full bg-[#FFF4E8] px-2.5 py-1 text-[10px] text-[#9B7042]">미연결</span></div>
              <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium">콘텐츠 성과 분석</p><p className="mt-1 text-xs text-[#918995]">도달·저장·공유·팔로우 전환을 기록해 90일 계획과 비교</p></div><span className="shrink-0 rounded-full bg-[#FFF4E8] px-2.5 py-1 text-[10px] text-[#9B7042]">후속 개발</span></div>
            </div>
          </div>
        </section>

        <footer className="mt-10 border-t border-[#EAE6E8] pt-5 text-center text-[10px] tracking-[.16em] text-[#B0A8B2]">PICKMOM LIFE · FIND WHAT MATTERS</footer>
      </div>
    </main>
  );
}
