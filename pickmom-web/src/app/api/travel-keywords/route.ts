import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { topicKey, travelSearchAliases, travelSearchSubject, type SearchSignal } from "../../travel-series/travel-topic-evidence";

const googleEndpoint = "https://suggestqueries.google.com/complete/search";

async function googleSuggestions(query: string): Promise<SearchSignal[]> {
  const url = new URL(googleEndpoint);
  url.search = new URLSearchParams({ client: "firefox", hl: /[가-힣]/.test(query) ? "ko" : "en", gl: "kr", q: query }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(4500), next: { revalidate: 21600 } });
  if (!response.ok) return [];
  const result: unknown = await response.json();
  if (!Array.isArray(result) || !Array.isArray(result[1])) return [];
  return result[1].flatMap((keyword: unknown) => typeof keyword === "string" && keyword.length <= 150 ? [{ keyword, provider: "google" }] : []);
}

function monthlyCount(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  return typeof value === "string" && /^<?\s*\d+$/.test(value) ? value : undefined;
}

async function naverSuggestions(subject: string): Promise<SearchSignal[]> {
  const apiKey = process.env.NAVER_SEARCHAD_API_KEY?.trim();
  const secret = process.env.NAVER_SEARCHAD_SECRET_KEY?.trim();
  const customer = process.env.NAVER_SEARCHAD_CUSTOMER_ID?.trim();
  if (!apiKey || !secret || !customer) return [];
  const url = new URL("https://api.searchad.naver.com/keywordstool");
  url.search = new URLSearchParams({ hintKeywords: subject.replace(/\s+/g, ""), showDetail: "1" }).toString();
  const timestamp = Date.now().toString();
  const signature = createHmac("sha256", secret).update(`${timestamp}.GET.${url.pathname}`).digest("base64");
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4500), headers: {
    "X-API-KEY": apiKey, "X-Customer": customer, "X-Timestamp": timestamp, "X-Signature": signature,
  } });
  if (!response.ok) return [];
  const data = await response.json() as { keywordList?: { relKeyword?: string; monthlyPcQcCnt?: unknown; monthlyMobileQcCnt?: unknown }[] };
  return (data.keywordList ?? []).flatMap(({ relKeyword, monthlyPcQcCnt, monthlyMobileQcCnt }) =>
    typeof relKeyword === "string" && relKeyword.length <= 150
      ? [{ keyword: relKeyword, provider: "naver", pc: monthlyCount(monthlyPcQcCnt), mobile: monthlyCount(monthlyMobileQcCnt) }]
      : []);
}

export async function GET(request: NextRequest) {
  const region = request.nextUrl.searchParams.get("region")?.trim().slice(0, 60) ?? "";
  const hotel = request.nextUrl.searchParams.get("hotel")?.trim().slice(0, 120) ?? "";
  const subject = travelSearchSubject(hotel, region);
  const subjectKey = topicKey(subject);
  if (subjectKey.length < 2) return NextResponse.json({ signals: [] });

  const localSuffixes: Record<string, string[]> = {
    와이키키: ["", " 공항", " 다이아몬드 헤드", " 트롤리", " 서핑", " 수족관", " 하나우마"],
    힐로: ["", " 렌터카", " 화산", " 폭포", " 파머스마켓", " 숙소", " 공항"],
    하와이: ["", " 섬 이동", " 힐로", " 와이키키 힐로", " 렌터카", " 국내선"],
  };
  const focused = request.nextUrl.searchParams.get("focused") === "1";
  const details = request.nextUrl.searchParams.getAll("subject").map(value => value.trim().slice(0, 40)).filter(Boolean).slice(0, 6);
  const regional = localSuffixes[region] ?? ["", " 호텔", " 가볼만한 곳", " 공항", " 여행 체험"];
  const aliases = [...new Set([...travelSearchAliases(subject), ...(hotel && region ? [region] : [])])];
  const keys = aliases.map(topicKey);
  const baseline = hotel
    ? [...["", " 조", " 리", " 객", " 주", " 수", " 비교"].map(suffix => subject + suffix), ...travelSearchAliases(subject).slice(1),
      ...(localSuffixes[region] ?? []).map(suffix => region + suffix)]
    : regional.map(suffix => subject + suffix);
  // Audience/season queries supplement the baseline; they must not replace it.
  const targeted = focused ? details.map(detail => (hotel && !/공항|차량|투어|체험|레스토랑|축제/.test(detail) ? subject : region || subject) + " " + detail) : [];
  const queries = [...new Set([...targeted, ...baseline])].slice(0, 14);
  const naverQueries = [...new Set([subject, ...targeted])].slice(0, 7);
  const results = await Promise.allSettled([...naverQueries.map(naverSuggestions), ...queries.map(googleSuggestions)]);
  const distinct = new Map<string, SearchSignal>();
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    for (const signal of result.value) {
      const key = topicKey(signal.keyword);
      if (!keys.some(subjectAlias => subjectAlias && key.includes(subjectAlias)) || keys.includes(key)) continue;
      const previous = distinct.get(key);
      const hasCounts = (item: SearchSignal) => item.pc !== undefined || item.mobile !== undefined;
      if (!previous || (signal.provider === "naver" && (previous.provider !== "naver" || (!hasCounts(previous) && hasCounts(signal))))) distinct.set(key, signal);
    }
  }
  const monthly=(s:SearchSignal)=>{const count=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?v:typeof v==="string"&&/^\d+$/.test(v)?Number(v):undefined;const pc=count(s.pc),mobile=count(s.mobile);return s.provider==="naver"&&pc!==undefined&&mobile!==undefined?pc+mobile:-1;};
  const measured=[...distinct.values()].filter(s=>monthly(s)>=0).sort((a,b)=>monthly(b)-monthly(a));
  const other=[...distinct.values()].filter(s=>monthly(s)<0);
  // Reserve room for both sources; do not let a broad high-volume keyword list crowd out suggestions.
  const suggestions=other.filter(s=>s.provider==="google"),naverUnknown=other.filter(s=>s.provider==="naver");
  const chosen=[...measured.slice(0,65),...suggestions.slice(0,30),...naverUnknown.slice(0,5)];
  const selected=new Set(chosen.map(s=>topicKey(s.keyword)));
  return NextResponse.json({ signals: [...chosen,...[...measured,...other].filter(s=>!selected.has(topicKey(s.keyword)))].slice(0,100) });
}
