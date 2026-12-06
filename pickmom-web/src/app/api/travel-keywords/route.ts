import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { topicKey, travelSearchAliases, travelSearchSubject, type SearchSignal, type ShoppingStatus } from "../../travel-series/travel-topic-evidence";

import { englishInboundQueries, englishKoreaDestination, isInboundTravelSuggestion, isKoreanTravelDestination, parseShoppingTravelClicks, shoppingTravelKeywords } from "../../travel-series/travel-keyword-sources";

const googleEndpoint = "https://suggestqueries.google.com/complete/search";

async function googleSuggestions(query: string, inboundPlace?: string): Promise<SearchSignal[]> {
  const url = new URL(googleEndpoint);
  url.search = new URLSearchParams({ client: "firefox", hl: inboundPlace || !/[가-힣]/.test(query) ? "en" : "ko", gl: inboundPlace ? "us" : "kr", q: query }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(4500), next: { revalidate: 21600 } });
  if (!response.ok) return [];
  const result: unknown = await response.json();
  if (!Array.isArray(result) || !Array.isArray(result[1])) return [];
  const matched: SearchSignal[] = result[1].flatMap((keyword: unknown) => typeof keyword === "string" && keyword.length <= 150 &&
    (!inboundPlace || isInboundTravelSuggestion(keyword, inboundPlace))
    ? [{ keyword, provider: "google", ...(inboundPlace ? { market: "inbound" as const } : {}) }] : []);
  return inboundPlace ? matched.slice(0, 2) : matched;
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

async function naverShoppingClicks(region: string, hotel: string, domestic: boolean): Promise<{ signals: SearchSignal[]; status: ShoppingStatus }> {
  const clientId = process.env.NAVER_CLIENT_ID?.trim();
  const secret = process.env.NAVER_CLIENT_SECRET?.trim();
  const category = (domestic ? process.env.NAVER_SHOPPING_DOMESTIC_CATEGORY_ID : process.env.NAVER_SHOPPING_OVERSEAS_CATEGORY_ID)?.trim();
  if (!clientId || !secret || !category || !/^\d+$/.test(category)) return { signals: [], status: "not-configured" };
  const terms = shoppingTravelKeywords(region, hotel, domestic);
  if (!terms.length) return { signals: [], status: "empty" };
  const today = new Date();
  const pastMonth = new Date(today.getTime() - 28 * 86_400_000);
  const date = (day: Date) => day.toISOString().slice(0, 10);
  try {
    const response = await fetch("https://naverapihub.apigw.ntruss.com/shopping/v1/category/keywords", {
      method: "POST",
      headers: { "X-NCP-APIGW-API-KEY-ID": clientId, "X-NCP-APIGW-API-KEY": secret, "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: date(pastMonth), endDate: date(today), timeUnit: "week", category,
        keyword: terms.map(term => ({ name: term, param: [term] })),
      }),
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });
    if (!response.ok) return { signals: [], status: "unavailable" };
    const signals = parseShoppingTravelClicks(await response.json(), terms);
    return signals ? { signals, status: signals.length ? "ok" : "empty" } : { signals: [], status: "unavailable" };
  } catch {
    return { signals: [], status: "unavailable" };
  }
}

export async function GET(request: NextRequest) {
  const region = request.nextUrl.searchParams.get("region")?.trim().slice(0, 60) ?? "";
  const hotel = request.nextUrl.searchParams.get("hotel")?.trim().slice(0, 120) ?? "";
  const country = request.nextUrl.searchParams.get("country")?.trim().slice(0, 60) ?? "";
  const domestic = isKoreanTravelDestination(country || region);
  const englishPlace = englishKoreaDestination(country, region);
  const subject = travelSearchSubject(hotel, region);
  const subjectKey = topicKey(subject);
  if (subjectKey.length < 2 && !/^[가-힣]$/.test(subjectKey)) return NextResponse.json({ signals: [] });

  const localSuffixes: Record<string, string[]> = {
    와이키키: ["", " 공항", " 다이아몬드 헤드", " 트롤리", " 서핑", " 수족관", " 하나우마"],
    힐로: ["", " 렌터카", " 화산", " 폭포", " 파머스마켓", " 숙소", " 공항"],
    하와이: ["", " 섬 이동", " 힐로", " 와이키키 힐로", " 렌터카", " 국내선"],
  };
  const focused = request.nextUrl.searchParams.get("focused") === "1";
  const details = request.nextUrl.searchParams.getAll("subject").map(value => value.trim().slice(0, 40)).filter(Boolean).slice(0, 6);
  const regional = localSuffixes[region] ?? [" 여행", " 호텔", " 가볼만한 곳", " 공항 이동", " 여행 패키지", " 투어", " 입장권"];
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
  const [results, shopping] = await Promise.all([
    Promise.allSettled([
      ...naverQueries.map(naverSuggestions),
      ...queries.map(query => googleSuggestions(query)),
      ...englishInboundQueries(englishPlace).map(query => googleSuggestions(query, englishPlace)),
    ]),
    naverShoppingClicks(region || subject, hotel, domestic),
  ]);
  const distinct = new Map<string, SearchSignal>();
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    for (const signal of result.value) {
      const key = topicKey(signal.keyword);
      if (!signal.market && (!keys.some(subjectAlias => subjectAlias && key.includes(subjectAlias)) || keys.includes(key))) continue;
      const identity = [signal.provider, signal.market, key].join("/");
      const previous = distinct.get(identity);
      const hasCounts = (item: SearchSignal) => item.pc !== undefined || item.mobile !== undefined;
      if (!previous || (!hasCounts(previous) && hasCounts(signal))) distinct.set(identity, signal);
    }
  }
  const monthly=(s:SearchSignal)=>{const count=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?v:typeof v==="string"&&/^\d+$/.test(v)?Number(v):undefined;const pc=count(s.pc),mobile=count(s.mobile);return s.provider==="naver"&&pc!==undefined&&mobile!==undefined?pc+mobile:-1;};
  const measured=[...distinct.values()].filter(s=>monthly(s)>=0).sort((a,b)=>monthly(b)-monthly(a));
  const other=[...distinct.values()].filter(s=>monthly(s)<0);
  const inbound = other.filter(signal => signal.market === "inbound");
  const suggestions = other.filter(signal => signal.provider === "google" && !signal.market);
  const naverUnknown = other.filter(signal => signal.provider === "naver");
  return NextResponse.json({
    signals: [...measured.slice(0, inbound.length ? 45 : 60), ...suggestions.slice(0, 30),
      ...inbound.slice(0, 15), ...shopping.signals, ...naverUnknown.slice(0, 5)],
    shoppingStatus: shopping.status,
  });
}
