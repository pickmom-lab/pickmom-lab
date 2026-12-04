"use client";

import { useEffect, useMemo, useState } from "react";

type TravelMode = "자유여행" | "에어텔" | "패키지" | "아직 미정";
type TopicStatus = "아이디어" | "작성 예정" | "작성 시작" | "발행 완료" | "제외";
type TopicKind = "검색 유입형" | "비교·구매형" | "할인·특가형" | "경험·정보형";

import { travelPublicationQueue } from "./travel-publication";
import { getTravelTopicGroup, type TopicGroup } from "./travel-topic-intent";
import type { TravelContext } from "./travel-writing";

type TopicSeed = Omit<TravelTopic, "id" | "status">;

type TravelTopic = {
  id: string;
  title: string;
  keyword: string;
  kind: TopicKind;
  intent: string;
  affiliate: string;
  basis: string;
  status: TopicStatus;
  queuedAt?: number;
  group?: TopicGroup | "common" | "stay" | "golf" | "activities";
};

type TravelSeries = {
  id: string;
  destination: string;
  season: string;
  companions: string[];
  travelMode: TravelMode;
  notes: string;
  lodgingName?: string;
  stayed?: boolean;
  playedGolf?: boolean;
  topics: TravelTopic[];
  createdAt: string;
  keywordSources?: { url: string; title: string }[];
};

type Props = {
  postStatuses: ReadonlyMap<string, string>;
  onSelectTopic: (topic: { title: string; keyword: string; purpose: string; researchBrief: string; travel: TravelContext; queued: boolean }) => void;
};

const STORAGE_KEY = "pickmom-travel-series-v1";
const companionOptions = ["가족", "부모님 동반", "부부·커플", "성인 3인 이상", "대가족", "혼자"];
const companionGroupSizes: Record<string, string> = {
  "가족": "약 4인 (성인 2명·어린이 2명)",
  "부모님 동반": "약 6~7인 (성인 4명·아동 2명 기준)",
  "부부·커플": "성인 2인",
  "성인 3인 이상": "성인 3인 이상",
  "대가족": "8인 이상",
  "혼자": "1인",
};

function normalizeCompanions(companions: string[]) {
  return [...new Set(companions.map((item) => item === "아이 동반" ? "가족" : item === "친구" ? "성인 3인 이상" : item))];
}

function describeCompanions(companions: string[]) {
  return normalizeCompanions(companions)
    .map((item) => companionGroupSizes[item] ? `${item} · ${companionGroupSizes[item]}` : item)
    .join(" / ");
}
const modeOptions: TravelMode[] = ["아직 미정", "자유여행", "에어텔", "패키지"];

const topicGroups: Array<{ id: TopicGroup; label: string }> = [
  { id: "information", label: "정보형" },
  { id: "comparison", label: "비교형" },
  { id: "reservation", label: "예약형" },
];


function hasGolfNotes(notes: string) {
  return /골프|라운딩|라운드|그린피|티타임/.test(notes);
}

function makeTopics(series: Omit<TravelSeries, "topics">): TravelTopic[] {
  const trip = [series.destination, series.season].filter(Boolean).join(" ");
  const stay = [series.destination, series.lodgingName || "숙소", series.season].filter(Boolean).join(" ");
  const golf = [series.destination, "골프장", series.season].filter(Boolean).join(" ");
  // A single companion choice can provide a short title qualifier. Multiple choices
  // stay separate in the research brief.
  const partyLabel = normalizeCompanions(series.companions);
  const companion = partyLabel.length === 1 ? partyLabel[0] : "";
  const party = ({
    "가족": "4인 가족",
    "부모님 동반": "부모님 동반",
    "부부·커플": "2인",
    "성인 3인 이상": "성인 3인 이상",
    "대가족": "8인 이상 대가족",
    "혼자": "1인",
  } as Record<string, string>)[companion] || "";
  const withParty = (subject: string) => [party, subject].filter(Boolean).join(" ");
  const visited = series.travelMode !== "아직 미정";
  const topics: TopicSeed[] = [];
  const add = (group: TopicGroup, prefix: string, title: string, keyword: string, basis: string, affiliate = "", review = false) => {
    topics.push({
      group,
      title: `${prefix} ${title}`,
      keyword: `${prefix} ${keyword}`,
      kind: review ? "경험·정보형" : affiliate ? "비교·구매형" : "검색 유입형",
      intent: review ? "직접 이용 경험 확인" : affiliate ? `${affiliate} 전 조건 비교` : "여행 준비와 이용 정보 확인",
      affiliate,
      basis,
    });
  };

  add("information", trip, "날씨와 옷차림, 기온과 비에 대비하는 팁", "날씨 옷차림", "공식 기후 자료와 여행일 예보 확인");
  add("information", trip, "공항에서 시내 가는 방법", "공항 시내 이동", "공항 공식 안내에서 교통편·운행 시간·요금 확인");
  add("comparison", trip, "항공권 예약 전 비교 포인트", "항공권 예약", "수하물·환불 조건과 동일 일정 총액 확인", "항공권");
  add("comparison", trip, withParty("여행 이심 예약과 데이터 선택"), "이심 예약", "데이터 제공량·사용 기간·기기 호환 여부 확인", "이심");

  add("reservation", stay, withParty("객실 정원과 예약 조건"), withParty("객실 정원 예약 조건"), "공식 객실명·정원·아동 나이·침대 구성 확인", "숙소 예약");
  add("reservation", stay, "조식·수영장 조건과 예약 팁", "조식 수영장 예약", "조식 포함 요금과 시설 이용 조건 확인", "숙소 예약");
  add("reservation", stay, "공항 픽업 예약 방법", "공항 픽업 예약", "픽업 위치·짐 적재량·차량별 요금 확인", "픽업 예약");
  add("information", stay, withParty("숙소 위치와 시설 정리"), "숙소 위치 시설", "위치·접근성·시설 공식 안내 확인");
  add("information", stay, "수영장·조식 이용 포인트", "수영장 조식 이용", "운영 시간·아동 요금·휴장 여부 확인");
  if (visited && series.stayed) {
    add("information", stay, withParty("직접 묵은 후기"), "숙박 후기", "사용자가 제공한 실제 숙박 경험만 반영", "", true);
  }

  if (hasGolfNotes(series.notes)) {
    add("reservation", golf, "그린피 예약 전 확인할 점", "그린피 예약", "평일·주말 요금과 티타임 조건 확인", "골프 예약");
    add("comparison", golf, "캐디·카트 포함 여부 체크", "캐디 카트 비용", "그린피 포함 항목·추가 비용·팁 확인", "골프 예약");
    add("reservation", golf, withParty("라운딩 패키지 예약 팁"), "라운딩 패키지", "최소 예약 인원·픽업·포함 항목 확인", "골프 패키지");
    add("information", golf, "라운딩 준비물과 옷차림 정리", "라운딩 준비물", "골프장 복장 규정과 장비 대여 안내 확인");
    add("information", golf, withParty("라운딩 일정 짜는 법"), "라운딩 일정", "이동 시간·티타임 간격·체크인 기준 확인");
    if (visited && series.playedGolf) {
      add("information", golf, withParty("라운딩 직접 다녀온 후기"), "라운딩 후기", "사용자가 제공한 실제 라운딩 경험만 반영", "", true);
    }
  }

  if (/스파|마사지|네일|쇼핑|맛집|식당|투어|액티비티/.test(series.notes)) {
    add("reservation", trip, "현지 체험과 즐길 거리, 예약 조건 정리", "현지 체험 예약", "운영사 공식 정보와 예약 조건 확인", "체험 예약");
  }

  return topics.map((topic, index) => ({ ...topic, id: `${Date.now()}-${index}`, status: "아이디어" }));
}
function makeDiscountTopics(destination: string): TravelTopic[] {
  const place = destination.trim();
  const rows: Array<[string, string, string, string]> = [
    ["${place} 여행 할인 정보, 지금 확인할 쿠폰과 프로모션", "여행 할인", "호텔·항공·투어", "공식 프로모션과 적용 기간 확인"],
    ["${place} 호텔 할인코드와 카드 혜택, 예약 전 적용 조건 정리", "호텔 할인코드", "호텔 예약", "쿠폰 중복·결제수단·숙박일 조건 확인"],
    ["${place} 패키지여행 얼리버드·특가, 가격과 포함사항 비교", "패키지 특가", "여행사 패키지", "출발일·최종 결제액·추가 비용 확인"],
    ["${place} 리조트 프로모션, 조식·아동 혜택·연박 할인 확인", "리조트 프로모션", "호텔 예약", "대상 객실·아동 나이·투숙 기간 확인"],
    ["${place} 항공권 특가와 수하물 조건, 최종 결제액 비교", "항공권 특가", "항공권 예약", "유류할증료·수하물·환불 조건 확인"],
  ];
  return rows.map(([title, keyword, affiliate, basis], index) => ({
    id: `deal-${Date.now()}-${index}`, title: title.split("${place}").join(place), keyword: `${place} ${keyword}`,
    kind: "할인·특가형" as TopicKind, intent: "할인 적용 후 예약 여부 결정", affiliate, basis, status: "아이디어" as TopicStatus,
  }));
}

export default function TravelSeriesStudio({ onSelectTopic, postStatuses }: Props) {
  const [destination, setDestination] = useState("");
  const [season, setSeason] = useState("");
  const [companions, setCompanions] = useState<string[]>([]);
  const [travelMode, setTravelMode] = useState<TravelMode>("아직 미정");
  const [notes, setNotes] = useState("");
  const [lodgingName, setLodgingName] = useState("");
  const [stayed, setStayed] = useState(false);
  const [playedGolf, setPlayedGolf] = useState(false);
  const [series, setSeries] = useState<TravelSeries[]>([]);
  const [activeId, setActiveId] = useState("");
  const [tab, setTab] = useState<"series" | "discount">("series");
  const [loaded, setLoaded] = useState(false);
  const [researchingId, setResearchingId] = useState("");
  const [researchStatus, setResearchStatus] = useState<{ id: string; message: string }>();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as TravelSeries[];
        setSeries(saved);
        const previous = window.localStorage.getItem(STORAGE_KEY + "-active");
        setActiveId(saved.find((item) => item.id === previous)?.id || saved[0]?.id || "");
      }
    } catch { /* Keep the planner usable if saved data is invalid. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(series));
  }, [series, loaded]);

  useEffect(() => {
    if (loaded && activeId) window.localStorage.setItem(STORAGE_KEY + "-active", activeId);
  }, [activeId, loaded]);

  const activeSeries = useMemo(() => series.find((item) => item.id === activeId) || null, [series, activeId]);
  const updateActive = (updater: (current: TravelSeries) => TravelSeries) => {
    if (!activeId) return;
    setSeries((old) => old.map((item) => item.id === activeId ? updater(item) : item));
  };

  const researchKeywords = async (details: Omit<TravelSeries, "topics">) => {
    setResearchingId(details.id);
    setResearchStatus(undefined);
    try {
      const response = await fetch("/api/openai/travel-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "topics",
          query: [
            details.destination, details.season, details.lodgingName,
            describeCompanions(details.companions), details.travelMode, details.notes.slice(0, 800),
          ].filter(Boolean).join("\n"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "관련 키워드를 찾지 못했어요.");
      const suggestions = result.topics as { title: string; keyword: string; intent: string; group: TopicGroup }[];
      const topics: TravelTopic[] = suggestions.map((suggestion) => ({
        ...suggestion,
        id: crypto.randomUUID(),
        kind: suggestion.group === "information" ? "검색 유입형" : "비교·구매형",
        status: "아이디어",
        affiliate: "",
        basis: "검색 결과에서 찾은 글감이에요. 원고에 사용할 사실은 출처에서 확인해 주세요.",
      }));
      const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");
      setSeries((old) => old.map((current) => {
        if (current.id !== details.id) return current;
        const known = new Set(current.topics.flatMap((topic) => [normalize(topic.title), normalize(topic.keyword)]));
        const added = topics.filter((topic) => {
          const title = normalize(topic.title);
          const keyword = normalize(topic.keyword);
          if (known.has(title) || known.has(keyword)) return false;
          known.add(title);
          known.add(keyword);
          return true;
        });
        return { ...current, keywordSources: result.sources, topics: [...current.topics, ...added] };
      }));
    } catch (error) {
      setResearchStatus({ id: details.id, message: error instanceof Error ? error.message : "관련 키워드를 찾지 못했어요." });
    } finally {
      setResearchingId("");
    }
  };

  const generateSeries = () => {
    if (!destination.trim() || researchingId) return;
    const id = `series-${Date.now()}`;
    const details = {
      id, destination: destination.trim(), season: season.trim(), companions,
      travelMode, notes: notes.trim(),
      lodgingName: lodgingName.trim(), stayed, playedGolf,
      createdAt: new Date().toISOString(),
    };
    setSeries((old) => [{ ...details, topics: makeTopics(details) }, ...old]);
    setActiveId(id);
    setTab("series");
    void researchKeywords(details);
  };

  const generateDiscountIdeas = () => {
    if (!activeSeries) return;
    const deals = makeDiscountTopics(activeSeries.destination);
    updateActive((current) => ({ ...current, topics: [...current.topics, ...deals.filter((deal) => !current.topics.some((item) => item.title === deal.title))] }));
    setTab("discount");
  };

  const moveTopic = (topicId: string, targetId: string) => updateActive((current) => {
    const next = [...current.topics];
    const index = next.findIndex((item) => item.id === topicId);
    const target = next.findIndex((item) => item.id === targetId);
    if (index < 0 || target < 0) return current;
    [next[index], next[target]] = [next[target], next[index]];
    return { ...current, topics: next };
  });

  const setTopicStatus = (topicId: string, status: TopicStatus) => {
    const queuedAt = Date.now();
    updateActive((current) => ({
      ...current,
      topics: current.topics.map((item) => item.id === topicId
        ? { ...item, status, queuedAt: status === "작성 예정" ? item.queuedAt ?? queuedAt : undefined }
        : item),
    }));
  };

  const selectForWriting = (topic: TravelTopic) => {
    updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: item.status === "아이디어" ? "작성 시작" : item.status } : item) }));
    const isPreVisit = activeSeries?.travelMode === "아직 미정";
    const group = getTravelTopicGroup(topic);
    const purpose = group === "comparison" ? "비교·분석"
      : group === "reservation" ? "추천·판매"
      : !isPreVisit && topic.kind === "경험·정보형" ? "경험 리뷰" : "정보 제공";
    const researchBrief = [
      "[여행 콘텐츠 조사 기준]",
      `여행지: ${activeSeries?.destination || ""}`,
      `여행 시기: ${activeSeries?.season || "미정"}`,
      `동행과 계획 인원: ${describeCompanions(activeSeries?.companions ?? []) || "미선택"}`,
      "동행별 인원은 계획을 위한 기준입니다. 여러 유형이 선택되면 각각 별도 조건으로 다루고 인원을 합산하지 마세요.",
      `실제 이용 방식: ${activeSeries?.travelMode || "미정"}`,
      `추가 소재: ${activeSeries?.notes || "없음"}`,
      `콘텐츠 목적: ${isPreVisit ? `방문 전 ${purpose}` : topicGroups.find((item) => item.id === group)?.label} / ${topic.intent}`,
      topic.affiliate ? `제휴 연결 후보: ${topic.affiliate}` : "",
      `자료 확인 기준: ${topic.basis}`,
      isPreVisit ? "방문 전 글로 작성하되 선택된 정보형·비교형·예약형의 검색 의도를 유지하세요. 직접 방문·예약·이용한 경험을 만들지 말고, 공식 자료와 확인 가능한 상품 정보로 예약 전 확인 사항을 정리하세요." : `실제 이용한 방식은 ${activeSeries?.travelMode}입니다. 해당 방식의 경험은 사용자가 제공한 사실만 후기처럼 쓰고, 제공되지 않은 경험은 만들지 마세요.`,
      "가격·할인·재고·예약 가능 여부는 확인 날짜와 판매처를 표시하세요. 최저가를 입증하지 못하면 최저가라고 표현하지 마세요.",
      "검색량이 확인되지 않았다면 수치를 만들지 마세요. 네이버 블로그 검색 문서 수는 월간 검색량이 아니므로 검색량으로 표기하지 마세요.",
    ].filter(Boolean).join("\n");
    if (!activeSeries) return;
    const related = activeSeries.topics.filter((item) => item.id !== topic.id && item.status !== "제외" && getTravelTopicGroup(item) !== group).slice(0, 4);
    onSelectTopic({
      title: topic.title, keyword: topic.keyword, purpose, researchBrief, queued: topic.status === "작성 예정",
      travel: { contentId: activeSeries.id + "/" + topic.id, group, brief: researchBrief, related: related.map(({ id, title }) => ({ id, title })) },
    });
  };

  const visibleTopics = activeSeries?.topics.filter((topic) => topic.status !== "제외") || [];
  const queue = activeSeries ? travelPublicationQueue(activeSeries.id, visibleTopics, postStatuses) : [];
  const nextTopic = queue[0];
  const displayedTopics = visibleTopics.filter((topic) => tab === "series" || topic.kind === "할인·특가형");

  return <section className="mx-auto max-w-6xl space-y-5 pb-8">
    <div className="rounded-3xl bg-[#665174] p-6 text-white md:p-8">
      <p className="text-[10px] tracking-[.2em] text-[#DCCFE5]">PICKMOM LAB · TRAVEL CONTENT PLANNER</p>
      <h2 className="mt-3 text-2xl font-semibold md:text-3xl">여행 시리즈 기획</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#E8DFEC]">여행 정보를 입력하면 블로그에 올릴 수 있는 제목으로 연재 주제를 구성해요. 직접 다녀오지 않은 여행지도 사전 조사형 콘텐츠로 기획할 수 있어요.</p>
    </div>

    <div className="grid gap-5 lg:grid-cols-[minmax(16rem,0.65fr)_minmax(0,1.35fr)]">
      <div className="space-y-4 rounded-2xl border border-[#ECE8EA] bg-white p-5 md:p-6">
        <div><h3 className="font-semibold">여행 정보 입력</h3><p className="mt-1 text-xs text-[#918995]">동행 유형에 맞춰 기본 인원을 적용해요. 방문 전에도 정보형·비교형·예약형 글감을 만들 수 있어요.</p></div>
        <label className="block text-xs text-[#817787]">여행지 *<input value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="예: 나트랑, 오사카, 호주 시드니" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <label className="block text-xs text-[#817787]">여행 시기<input value={season} onChange={(event) => setSeason(event.target.value)} placeholder="예: 2027년 1월, 겨울방학, 미정" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <div><p className="text-xs text-[#817787]">동행 유형</p><div className="mt-2 flex flex-wrap gap-2">{companionOptions.map((item) => <button type="button" key={item} onClick={() => setCompanions((old) => old.includes(item) ? old.filter((value) => value !== item) : [...old, item])} className={`rounded-full border px-3 py-2 text-xs ${companions.includes(item) ? "border-[#8D789C] bg-[#F3EDF7] font-semibold text-[#665174]" : "border-[#EAE6E8] text-[#817787]"}`}>{item}</button>)}</div>{companions.length > 0 && <p className="mt-2 text-xs text-[#817787]">계획 인원 · {describeCompanions(companions)}</p>}</div>
        <label className="block text-xs text-[#817787]">실제 이용한 여행 방식<select value={travelMode} onChange={(event) => setTravelMode(event.target.value as TravelMode)} className="mt-2 w-full rounded-xl border border-[#E6E0E8] bg-white p-3 text-sm text-[#29252D]">{modeOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="block text-xs text-[#817787]">숙소 이름 (선택)<input value={lodgingName} onChange={(event) => setLodgingName(event.target.value)} placeholder="예: 알마 리조트" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#665869]">
          {travelMode !== "아직 미정" && <label className="flex items-center gap-2"><input type="checkbox" checked={stayed} onChange={(event) => setStayed(event.target.checked)} className="accent-[#665174]"/>직접 숙박했어요</label>}
          {travelMode !== "아직 미정" && hasGolfNotes(notes) && <label className="flex items-center gap-2"><input type="checkbox" checked={playedGolf} onChange={(event) => setPlayedGolf(event.target.checked)} className="accent-[#665174]"/>직접 라운딩했어요</label>}
        </div>
        <label className="block text-xs text-[#817787]">직접 경험 및 추가 소재<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} placeholder="예: 나트랑에서 라운딩한 골프장, 리조트 조식 경험, 아이와 가보고 싶은 곳" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm leading-6 text-[#29252D]"/></label>
        <button type="button" onClick={generateSeries} disabled={!destination.trim() || Boolean(researchingId)} className="w-full rounded-xl bg-[#665174] px-5 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#C9C1CE]">여행 시리즈 제목 만들기 →</button>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#ECE8EA] bg-white p-2">
          <button onClick={() => setTab("series")} className={`rounded-xl px-4 py-3 text-xs font-semibold ${tab === "series" ? "bg-[#665174] text-white" : "text-[#817787]"}`}>여행 시리즈</button>
          <button onClick={() => setTab("discount")} className={`rounded-xl px-4 py-3 text-xs font-semibold ${tab === "discount" ? "bg-[#665174] text-white" : "text-[#817787]"}`}>할인·특가 주제</button>
        </div>
        {series.length > 0 && <label className="block text-xs text-[#817787]">저장된 시리즈<select value={activeId} onChange={(event) => setActiveId(event.target.value)} className="mt-2 w-full rounded-xl border border-[#E6E0E8] bg-white p-3 text-sm text-[#29252D]">{series.map((item) => <option key={item.id} value={item.id}>{item.destination}{item.season ? ` · ${item.season}` : ""}</option>)}</select></label>}
        {!activeSeries ? <div className="rounded-2xl border border-dashed border-[#DED6E3] bg-white p-10 text-center"><p className="text-sm font-semibold text-[#665174]">아직 만든 여행 시리즈가 없어요.</p><p className="mt-2 text-xs text-[#918995]">왼쪽에 여행지를 입력하고 제목을 만들어 보세요.</p></div> : <>
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{activeSeries.destination} 콘텐츠 제목</h3><p className="mt-1 text-xs text-[#918995]">{activeSeries.season || "시기 미정"} · {describeCompanions(activeSeries.companions) || "동행 미선택"} · 이용 방식: {activeSeries.travelMode}</p></div><span className="rounded-full bg-[#F5F1F6] px-3 py-1 text-[10px] text-[#715B80]">{visibleTopics.length}개 주제</span></div>
            <div className="mt-3 flex flex-wrap gap-2"><button onClick={generateDiscountIdeas} className="rounded-lg border border-[#D8C9E5] bg-[#F8F5FA] px-3 py-2 text-xs font-semibold text-[#665174]">할인·특가 제목 추가</button><button onClick={() => void researchKeywords(activeSeries)} disabled={Boolean(researchingId)} className="rounded-lg border px-3 py-2 text-xs text-[#665174] disabled:opacity-50">관련 키워드 더 찾기</button></div>
          </div>
          {nextTopic && <section className="space-y-3 rounded-2xl border border-[#D8C9E5] bg-[#F8F5FA] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#493A54]">발행 대기열</h3>
              <button type="button" onClick={() => selectForWriting(nextTopic)} className="rounded-lg bg-[#665174] px-3 py-2 text-xs font-semibold text-white">다음 글 진행 →</button>
            </div>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {queue.map((topic) => <li key={topic.id} className="pl-1">
                {topic.title} <span className="text-xs text-[#665174]">{postStatuses.get(activeSeries.id + "/" + topic.id) || "작성 예정"}</span>
              </li>)}
            </ol>
          </section>}
          {researchingId === activeId && <p role="status" className="text-xs text-[#665174]">관련 검색어와 글감을 찾고 있어요.</p>}
          {researchStatus?.id === activeId && <p role="status" className="text-xs text-[#665174]">{researchStatus.message} 기본 추천 글감은 계속 사용할 수 있어요.</p>}
          {!!activeSeries.keywordSources?.length && <details className="text-xs text-[#665174]">
            <summary className="cursor-pointer">키워드 조사 출처</summary>
            <ul className="mt-2 space-y-2">{activeSeries.keywordSources.map(({ url, title }) => <li key={url}><a className="underline" href={url} target="_blank" rel="noreferrer">{title}</a></li>)}</ul>
          </details>}
          {tab === "discount" && <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4"><h3 className="font-semibold">할인·특가 콘텐츠 발굴</h3><p className="mt-2 text-xs leading-5 text-[#918995]">현재 판매 중인 할인이나 최저가를 자동 확인하는 기능은 아직 연결되지 않았어요. 아래는 프로모션을 조사하기 위한 제목 후보이며, 실제 혜택·기간·적용 조건을 확인한 뒤 발행해야 합니다.</p><button onClick={generateDiscountIdeas} className="mt-3 rounded-lg bg-[#665174] px-4 py-2.5 text-xs font-semibold text-white">할인·특가 제목 생성</button></div>}
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-semibold">{tab === "discount" ? "할인·특가 글감" : "주제별 글감"}</h3>
              <span className="text-xs text-[#665174]">발행 대기 {queue.length}개</span>
            </div>
            <div className="space-y-6">
              {topicGroups.map((group) => {
                const topics = displayedTopics.filter((topic) => getTravelTopicGroup(topic) === group.id);
                if (topics.length === 0) return null;
                return <section key={group.id} className="overflow-hidden rounded-xl border border-[#ECE5EF]">
                  <header className="border-b border-[#ECE5EF] bg-[#F7F3F9] px-4 py-3">
                    <h4 className="font-semibold text-[#493A54]">{group.label}</h4>
                  </header>
                  <ul className="divide-y divide-[#F0ECF1]">
                    {topics.map((topic, index) => {
                      const progress = postStatuses.get(activeSeries.id + "/" + topic.id);
                      const isReview = topic.kind === "경험·정보형" && activeSeries.travelMode !== "아직 미정";
                      const isSales = topic.kind === "비교·구매형" || topic.kind === "할인·특가형";
                      const badge = isReview ? "후기" : "";
                      return <li key={topic.id} className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          <input type="checkbox" aria-label={topic.title + " 작성 예정 선택"} checked={topic.status === "작성 예정" && progress !== "발행 완료"} disabled={progress === "발행 완료" || topic.status === "발행 완료"} onChange={(event) => setTopicStatus(topic.id, event.target.checked ? "작성 예정" : progress ? "작성 시작" : "아이디어")} className="mt-1 h-4 w-4 shrink-0 accent-[#665174]"/>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <h5 className="text-sm font-semibold leading-6 text-[#29252D]">{topic.title}</h5>
                              {badge && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">{badge}</span>}
                              {isSales && topic.affiliate && <span className="text-xs text-[#665174]">🔗 {topic.affiliate}</span>}
                            </div>
                            <p className="mt-0.5 text-xs leading-5 text-[#665869]">추천 키워드 · {topic.keyword}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                              <button onClick={() => selectForWriting(topic)} className="text-xs font-semibold text-[#665174] underline underline-offset-4">글쓰기 →</button>
                              {(progress || topic.status !== "아이디어") && <span className="text-xs text-[#665869]">{progress || topic.status}</span>}
                              <details className="w-full text-xs text-[#665869]">
                                <summary className="w-fit cursor-pointer">조사 기준·관리</summary>
                                <p className="mt-2 leading-5">{topic.basis}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <select aria-label={topic.title + " 진행 상태"} value={topic.status} onChange={(event) => setTopicStatus(topic.id, event.target.value as TopicStatus)} className="rounded-md border bg-white px-2 py-1.5"><option value="아이디어">아이디어</option><option value="작성 예정">작성 예정</option><option value="작성 시작">작성 시작</option><option value="발행 완료">발행 완료</option></select>
                                  <button onClick={() => moveTopic(topic.id, topics[index - 1].id)} disabled={index === 0} className="rounded-md border px-2 py-1.5 disabled:opacity-30">위로</button>
                                  <button onClick={() => moveTopic(topic.id, topics[index + 1].id)} disabled={index === topics.length - 1} className="rounded-md border px-2 py-1.5 disabled:opacity-30">아래로</button>
                                  <button onClick={() => updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: "제외" } : item) }))} className="rounded-md border px-2 py-1.5 text-[#8A4358]">제외</button>
                                </div>
                              </details>
                            </div>
                          </div>
                        </div>
                      </li>;
                    })}
                  </ul>
                </section>;
              })}
              {displayedTopics.length === 0 && <p className="text-sm text-[#665869]">표시할 글감이 없어요.</p>}
            </div>
          </div>
          <p className="text-[10px] leading-5 text-[#A49AA9]">저장된 시리즈는 현재 브라우저에 보관됩니다. 생성된 제목은 검색량 검증이나 실시간 가격 비교 결과가 아닙니다. 실제 경험이 없는 경우 사전 조사형으로 작성하고, 할인·최저가 표현은 판매처의 현재 조건을 확인한 뒤 사용하세요.</p>
        </>}
      </div>
    </div>
  </section>;
}
