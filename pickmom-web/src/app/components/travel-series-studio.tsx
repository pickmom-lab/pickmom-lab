"use client";

import { useEffect, useMemo, useState } from "react";

type TravelMode = "자유여행" | "에어텔" | "패키지" | "아직 미정";
type TopicStatus = "아이디어" | "작성 예정" | "작성 시작" | "발행 완료" | "제외";
type TopicKind = "검색 유입형" | "비교·구매형" | "할인·특가형" | "경험·정보형";

import { RoomEvidence, describeRooms, roomTopics, type Room } from "./travel-room-evidence";
import { TemplateSettings, readTemplate } from "./travel-template";
import { isNaverPostUrl, travelPublicationRows } from "./travel-publication";
import { getTravelTopicGroup, type TopicGroup } from "./travel-topic-intent";
import { travelPromptVersion, type TravelContext } from "./travel-writing";
import TripLibrary from "./trip-library";
import { nhaTrang, type TripDestination } from "./trip-photo-library";
import { nhaTrangExperience, nhaTrangTopics, travelStages } from "./nha-trang-plan";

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
  roomId?: string;
  keywordMetrics?: { monthly: string; source: string; checkedOn: string };
  stage?: number;
  asset?: "숙소" | "풀빌라" | "골프" | "투어";
  group?: TopicGroup | "common" | "stay" | "golf" | "activities";
};

type TravelSeries = {
  id: string;
  destination: string;
  tripDestination?: TripDestination;
  season: string;
  companions: string[];
  travelMode: TravelMode;
  notes: string;
  lodgingName?: string;
  stayed?: boolean;
  playedGolf?: boolean;
  rooms?: Room[];
  roomResearch?: { memo: string; sources: { url: string; title: string }[] };
  topics: TravelTopic[];
  createdAt: string;
  keywordSources?: { url: string; title: string }[];
};

type Props = {
  view: "planner" | "publication";
  onOpenPublication: () => void;
  postsByTopic: ReadonlyMap<string, { status: string; title: string; url?: string }>;
  onSelectTopic: (topic: { title: string; keyword: string; purpose: string; researchBrief: string; travel: TravelContext }) => void;
};

const STORAGE_KEY = "pickmom-travel-series-v1";
const publicationDestinationKey = (series: TravelSeries) =>
  series.tripDestination?.id ?? series.destination;

const nhaTrangSeries: TravelSeries = {
  id: "studio-nha-trang",
  destination: nhaTrang.region,
  tripDestination: nhaTrang,
  season: "",
  companions: ["가족"],
  travelMode: "아직 미정",
  notes: nhaTrangExperience,
  lodgingName: "알마 리조트",
  stayed: true,
  playedGolf: true,
  createdAt: "",
  topics: nhaTrangTopics.map(([stage, title, group], index) => ({
    id: `studio-${index + 1}`, stage, title, keyword: title, group,
    asset: title.includes("풀빌라") ? "풀빌라" : stage === 3 ? "숙소"
      : title.includes("골프") || title.includes("라운딩") ? "골프" : title.includes("투어") ? "투어" : undefined,
    kind: group === "reservation" || group === "comparison" ? "비교·구매형" : "경험·정보형",
    intent: travelStages[stage],
    affiliate: "",
    basis: "실제 경험과 공식 조사 자료의 출처를 구분하고 객실명, 결제액, 골프장명은 자료 확인 전 미확인으로 표시하세요.",
    status: index < 15 ? "작성 예정" : "아이디어",
    queuedAt: index < 15 ? index + 1 : undefined,
  })),
};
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
  { id: "reservation", label: "예약유도형" },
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
      intent: review ? "직접 이용 경험 확인" : group === "reservation" ? "내 조건에 맞게 예약할 수 있는지 확인" : group === "comparison" ? "대안별 차이와 선택 기준 확인" : "여행 준비와 이용 정보 확인",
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
  add("reservation", stay, "예약 전 확인할 할인과 적용 조건", "숙소 예약 할인 조건", "공식 프로모션의 적용 기간·대상 객실·중복 조건 확인", "숙소 예약");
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

  const specific = roomTopics(stay, series.rooms || []).map((topic): TopicSeed => ({
    ...topic, kind: topic.group === "information" ? "검색 유입형" : "비교·구매형",
  }));
  return [...specific, ...topics].map((topic, index) => ({ ...topic, id: `${series.id}-${index}`, status: "아이디어" }));
}
export default function TravelSeriesStudio({ onSelectTopic, view, onOpenPublication, postsByTopic }: Props) {
  const [destination, setDestination] = useState("");
  const [tripDestination, setTripDestination] = useState<TripDestination>();
  const [stage, setStage] = useState<number>();
  const [season, setSeason] = useState("");
  const [companions, setCompanions] = useState<string[]>([]);
  const [travelMode, setTravelMode] = useState<TravelMode>("아직 미정");
  const [notes, setNotes] = useState("");
  const [lodgingName, setLodgingName] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [stayed, setStayed] = useState(false);
  const [playedGolf, setPlayedGolf] = useState(false);
  const [series, setSeries] = useState<TravelSeries[]>([]);
  const [activeId, setActiveId] = useState("");
  const [publicationDestination, setPublicationDestination] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [researchingId, setResearchingId] = useState("");
  const [researchStatus, setResearchStatus] = useState<{ id: string; message: string }>();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as TravelSeries[];
        setSeries(saved.some(item => item.id === nhaTrangSeries.id) ? saved : [...saved, nhaTrangSeries]);
        const previous = window.localStorage.getItem(STORAGE_KEY + "-active");
        setActiveId(saved.find((item) => item.id === previous)?.id || saved[0]?.id || nhaTrangSeries.id);
      } else {
        setSeries([nhaTrangSeries]);
        setActiveId(nhaTrangSeries.id);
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
            describeCompanions(details.companions), details.travelMode, details.notes.slice(0, 500), describeRooms(details.rooms || []),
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
      id, destination: destination.trim(), tripDestination, season: season.trim(), companions,
      travelMode, notes: notes.trim(),
      lodgingName: lodgingName.trim(), stayed, playedGolf, rooms: rooms.filter((room) => room.label.trim()),
      createdAt: new Date().toISOString(),
    };
    setSeries((old) => [{ ...details, topics: makeTopics(details) }, ...old]);
    setActiveId(id);
    setStage(undefined);
    void researchKeywords(details);
  };

  const moveTopic = (topicId: string, targetId: string) => updateActive((current) => {
    const next = [...current.topics];
    const index = next.findIndex((item) => item.id === topicId);
    const target = next.findIndex((item) => item.id === targetId);
    if (index < 0 || target < 0) return current;
    [next[index], next[target]] = [next[target], next[index]];
    return { ...current, topics: next };
  });

  const setTopicStatus = (topicId: string, status: TopicStatus, seriesId = activeId) => {
    const queuedAt = Date.now();
    setSeries((old) => old.map((current) => current.id !== seriesId ? current : ({
      ...current,
      topics: current.topics.map((item) => item.id === topicId
        ? { ...item, status, queuedAt: status === "작성 예정" ? item.queuedAt ?? queuedAt : undefined }
        : item),
    })));
  };

  const selectForWriting = (selectedSeries: TravelSeries, topic: TravelTopic) => {
    window.localStorage.setItem(STORAGE_KEY + "-active", selectedSeries.id);
    const hasStudioExperience = selectedSeries.id === nhaTrangSeries.id;
    const isPreVisit = selectedSeries.travelMode === "아직 미정" && !hasStudioExperience;
    const group = getTravelTopicGroup(topic);
    const purpose = group === "comparison" ? "비교·분석"
      : group === "reservation" ? "추천·판매"
      : !isPreVisit && topic.kind === "경험·정보형" ? "경험 리뷰" : "정보 제공";
    const room = selectedSeries.rooms?.find((candidate) => candidate.id === topic.roomId);
    const researchBrief = [
      "[여행 콘텐츠 조사 기준]",
      `여행지: ${[selectedSeries.tripDestination?.country, selectedSeries.destination].filter(Boolean).join(" / ")}`,
      `여행 시기: ${selectedSeries.season || "미정"}`,
      `동행과 계획 인원: ${describeCompanions(selectedSeries.companions ?? []) || "미선택"}`,
      "동행별 인원은 계획을 위한 기준입니다. 여러 유형이 선택되면 각각 별도 조건으로 다루고 인원을 합산하지 마세요.",
      `실제 이용 방식: ${selectedSeries.travelMode || "미정"}`,
      describeRooms(selectedSeries.rooms || []),
      `추가 소재: ${selectedSeries.notes || "없음"}`,
      `콘텐츠 목적: ${isPreVisit ? `방문 전 ${purpose}` : topicGroups.find((item) => item.id === group)?.label} / ${topic.intent}`,
      topic.affiliate ? `제휴 연결 후보: ${topic.affiliate}` : "",
      `자료 확인 기준: ${topic.basis}`,
      isPreVisit ? "방문 전 글로 작성하되 선택된 정보형·비교형·예약유도형의 검색 의도를 유지하세요. 직접 방문·예약·이용한 경험을 만들지 말고, 공식 자료와 확인 가능한 상품 정보로 예약 전 확인 사항을 정리하세요." : "사용자가 제공한 경험만 후기로 쓰고 공식 자료는 별도 표시하세요. 사진이 부족하면 직접 촬영한 사진만 경험 사진으로 쓰고, 공식 사진은 출처와 이용 허락을 확인하세요.",
      "가격·할인·재고·예약 가능 여부는 확인 날짜와 판매처를 표시하세요. 최저가를 입증하지 못하면 최저가라고 표현하지 마세요.",
      "검색량이 확인되지 않았다면 수치를 만들지 마세요. 네이버 블로그 검색 문서 수는 월간 검색량이 아니므로 검색량으로 표기하지 마세요.",
    ].filter(Boolean).join("\n");
    const related = selectedSeries.topics.filter((item) => item.id !== topic.id && item.status !== "제외" && getTravelTopicGroup(item) !== group).slice(0, 4);
    onSelectTopic({
      title: topic.title, keyword: topic.keyword, purpose, researchBrief,
      travel: {
        contentId: selectedSeries.id + "/" + topic.id,
        destinationId: selectedSeries.tripDestination?.id,
        templateVersion: travelPromptVersion,
        asset: topic.asset,
        group, brief: researchBrief, template: readTemplate(group), experience: room?.experience,
        sourceCandidates: room ? { officialUrl: room.official, otaUrl: room.booking } : undefined, related: related.map(({ id, title }) => ({ id, title })),
      },
    });
  };

  const displayedTopics = activeSeries?.topics.filter((topic) => topic.status !== "제외" && (stage === undefined || topic.stage === stage)) || [];
  const publicationRows = travelPublicationRows(series, postsByTopic);
  const selectedCount = publicationRows.filter((row) => row.series.id === activeId && row.status !== "발행 완료").length;
  const destinations = new Map(publicationRows.map(({ series: item }) => [
    publicationDestinationKey(item), [item.tripDestination?.country, item.destination].filter(Boolean).join(" / "),
  ]));
  const activeDestination = activeSeries ? publicationDestinationKey(activeSeries) : "";
  const currentDestination = destinations.has(publicationDestination) ? publicationDestination
    : destinations.has(activeDestination) ? activeDestination : destinations.keys().next().value;
  const rows = publicationRows.filter((row) => publicationDestinationKey(row.series) === currentDestination);
  const next = rows.find((row) => row.status !== "발행 완료");

  if (view === "publication") return <section className="mx-auto max-w-5xl space-y-5 pb-8">
    {!loaded ? <p role="status" className="p-4 text-sm">발행 목록을 불러오고 있어요.</p> : !rows.length ? <p className="rounded-2xl border bg-white p-5 text-sm">여행시리즈에서 글감을 선택하면 여기에 표시돼요.</p> : <>
      <label className="block text-xs text-[#665869]">여행지
        <select value={currentDestination} onChange={(event) => setPublicationDestination(event.target.value)} className="ml-2 rounded-lg border bg-white p-2 text-sm">
          {Array.from(destinations, ([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <ol className="divide-y rounded-2xl border bg-white">
        {rows.map((row, index) => {
          const { series: item, topic, post, status, key } = row;
          const group = topicGroups.find((entry) => entry.id === getTravelTopicGroup(topic))?.label;
          const isNext = key === next?.key;
          const completed = status === "발행 완료";
          return <li key={key} className="flex flex-wrap items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#665174]">{index + 1}번째 · {group} · {status}{isNext ? " · 다음 글" : ""}{item.season ? " · " + item.season : ""}</p>
              <h3 className="mt-1 break-words text-sm font-semibold">{post?.title || topic.title}</h3>
              {post?.title && post.title !== topic.title && <p className="mt-1 text-xs text-[#665869]">선택한 글감 · {topic.title}</p>}
              <p className="mt-1 text-xs text-[#665869]">추천 키워드 · {topic.keyword}</p>
              <p className="mt-1 text-xs text-[#665869]">{topic.intent}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {completed && post?.url && isNaverPostUrl(post.url) && <a href={post.url} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-xs text-[#665174]">발행 글 보기</a>}
              {(isNext || (completed && post)) && <button type="button" onClick={() => selectForWriting(item, topic)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${isNext ? "bg-[#665174] text-white" : "border text-[#665174]"}`}>{completed ? "등록 정보 보기" : post ? "원고 이어서 편집" : "이 글 쓰기"}</button>}
              {!completed && <button type="button" onClick={() => setTopicStatus(topic.id, "아이디어", item.id)} className="rounded-lg border px-3 py-2 text-xs text-[#665869]">대기에서 빼기</button>}
            </div>
          </li>;
        })}
      </ol>
    </>}
  </section>;

  return <section className="mx-auto max-w-6xl space-y-5 pb-8">
    <div className="rounded-3xl bg-[#665174] p-6 text-white md:p-8">
      <p className="text-[10px] tracking-[.2em] text-[#DCCFE5]">PICKMOM LAB · PICKMOM TRIP STUDIO</p>
      <h2 className="mt-3 text-2xl font-semibold md:text-3xl">여행 관리</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#E8DFEC]">여행 정보를 입력하면 블로그에 올릴 수 있는 제목으로 연재 주제를 구성해요. 직접 다녀오지 않은 여행지도 사전 조사형 콘텐츠로 기획할 수 있어요.</p>
    </div>
    <TripLibrary onChooseDestination={item => {
      setTripDestination(item);
      setDestination(item.region);
      setStage(undefined);
      const existing = series.find(entry => entry.tripDestination?.id === item.id);
      if (existing) setActiveId(existing.id);
    }} />

    <div className="grid gap-5 lg:grid-cols-[minmax(16rem,0.65fr)_minmax(0,1.35fr)]">
      <div className="space-y-4 rounded-2xl border border-[#ECE8EA] bg-white p-5 md:p-6">
        <div><h3 className="font-semibold">여행 정보 입력</h3><p className="mt-1 text-xs text-[#918995]">동행 유형에 맞춰 기본 인원을 적용해요. 방문 전에도 정보형·비교형·예약유도형 글감을 만들 수 있어요.</p></div>
        <label className="block text-xs text-[#817787]">여행지 *{tripDestination && ` · ${tripDestination.country}`}<input value={destination} onChange={(event) => { setDestination(event.target.value); setTripDestination(undefined); }} placeholder="예: 나트랑, 오사카, 호주 시드니" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <label className="block text-xs text-[#817787]">여행 시기<input value={season} onChange={(event) => setSeason(event.target.value)} placeholder="예: 2027년 1월, 겨울방학, 미정" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <div><p className="text-xs text-[#817787]">동행 유형</p><div className="mt-2 flex flex-wrap gap-2">{companionOptions.map((item) => <button type="button" key={item} onClick={() => setCompanions((old) => old.includes(item) ? old.filter((value) => value !== item) : [...old, item])} className={`rounded-full border px-3 py-2 text-xs ${companions.includes(item) ? "border-[#8D789C] bg-[#F3EDF7] font-semibold text-[#665174]" : "border-[#EAE6E8] text-[#817787]"}`}>{item}</button>)}</div>{companions.length > 0 && <p className="mt-2 text-xs text-[#817787]">계획 인원 · {describeCompanions(companions)}</p>}</div>
        <label className="block text-xs text-[#817787]">실제 이용한 여행 방식<select value={travelMode} onChange={(event) => setTravelMode(event.target.value as TravelMode)} className="mt-2 w-full rounded-xl border border-[#E6E0E8] bg-white p-3 text-sm text-[#29252D]">{modeOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="block text-xs text-[#817787]">숙소 이름 (선택)<input value={lodgingName} onChange={(event) => setLodgingName(event.target.value)} placeholder="예: 알마 리조트" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#665869]">
          {travelMode !== "아직 미정" && <label className="flex items-center gap-2"><input type="checkbox" checked={stayed} onChange={(event) => setStayed(event.target.checked)} className="accent-[#665174]"/>직접 숙박했어요</label>}
          {travelMode !== "아직 미정" && hasGolfNotes(notes) && <label className="flex items-center gap-2"><input type="checkbox" checked={playedGolf} onChange={(event) => setPlayedGolf(event.target.checked)} className="accent-[#665174]"/>직접 라운딩했어요</label>}
        </div>
        <label className="block text-xs text-[#817787]">직접 경험 및 추가 소재<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} placeholder="예: 나트랑에서 라운딩한 골프장, 리조트 조식 경험, 아이와 가보고 싶은 곳" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm leading-6 text-[#29252D]"/></label>
        <RoomEvidence rooms={rooms} onChange={setRooms} />
        <button type="button" onClick={generateSeries} disabled={!destination.trim() || Boolean(researchingId)} className="w-full rounded-xl bg-[#665174] px-5 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#C9C1CE]">여행 시리즈 제목 만들기 →</button>
      </div>

      <div className="space-y-4">
        {series.length > 0 && <label className="block text-xs text-[#817787]">저장된 시리즈<select value={activeId} onChange={(event) => { setActiveId(event.target.value); setStage(undefined); }} className="mt-2 w-full rounded-xl border border-[#E6E0E8] bg-white p-3 text-sm text-[#29252D]">{series.map((item) => <option key={item.id} value={item.id}>{item.tripDestination ? `${item.tripDestination.country} / ` : ""}{item.destination}{item.season ? ` · ${item.season}` : ""}</option>)}</select></label>}
        {activeSeries?.id === nhaTrangSeries.id && <>
          <label className="block text-xs text-[#817787]">여행 준비 단계
            <select className="ml-2 rounded-lg border bg-white p-2 text-sm" value={stage ?? ""} onChange={event => setStage(event.target.value === "" ? undefined : Number(event.target.value))}>
              <option value="">전체</option>{travelStages.map((label, index) => <option key={label} value={index}>{label}</option>)}
            </select>
          </label>
          <details className="rounded-xl border bg-white p-3 text-sm">
            <summary>나트랑 여행 기록과 촬영 체크리스트</summary>
            <p className="mt-2 whitespace-pre-line">{nhaTrangExperience}</p>
            <ul className="mt-2 list-disc pl-5">
              <li>객실 입구에서 전체 구조와 이동 통로</li>
              <li>킹베드 주변, 펼친 소파베드와 남는 공간</li>
              <li>별도 샤워 공간과 실제 객실 전망</li>
              <li>키즈클럽 입구와 동반 안내, 촬영 가능한 활동</li>
              <li>골프장 표지, 실제 코스, 개인정보를 가린 비용 영수증</li>
            </ul>
          </details>
        </>}
        {!activeSeries ? <div className="rounded-2xl border border-dashed border-[#DED6E3] bg-white p-10 text-center"><p className="text-sm font-semibold text-[#665174]">아직 만든 여행 시리즈가 없어요.</p><p className="mt-2 text-xs text-[#918995]">왼쪽에 여행지를 입력하고 제목을 만들어 보세요.</p></div> : <>
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{activeSeries.destination} 콘텐츠 제목</h3><p className="mt-1 text-xs text-[#918995]">{activeSeries.season || "시기 미정"} · {describeCompanions(activeSeries.companions) || "동행 미선택"} · 이용 방식: {activeSeries.travelMode}</p></div><span className="rounded-full bg-[#F5F1F6] px-3 py-1 text-[10px] text-[#715B80]">{displayedTopics.length}개 주제</span></div>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => { setPublicationDestination(publicationDestinationKey(activeSeries)); onOpenPublication(); }} className="rounded-lg bg-[#665174] px-3 py-2 text-xs font-semibold text-white">글감 관리 {selectedCount > 0 ? `(${selectedCount}) ` : ""}→</button><button onClick={() => void researchKeywords(activeSeries)} disabled={Boolean(researchingId)} className="rounded-lg border px-3 py-2 text-xs text-[#665174] disabled:opacity-50">관련 키워드 더 찾기</button></div>
          </div>
          <RoomEvidence key={activeId} rooms={activeSeries.rooms || []} onChange={(next) => {
            updateActive((current) => ({ ...current, rooms: next, roomResearch: undefined }));
          }} query={[activeSeries.destination, activeSeries.lodgingName].filter(Boolean).join(" ")}
            report={activeSeries.roomResearch}
            onReport={(report, queriedRooms) => updateActive((current) =>
              JSON.stringify(current.rooms || []) === JSON.stringify(queriedRooms) ? { ...current, roomResearch: report } : current)}
            onPlan={() => updateActive((current) => {
              const planned = makeTopics(current).slice(0, roomTopics("", current.rooms || []).length);
              const existing = new Set(current.topics.map((topic) => topic.keyword));
              return { ...current, topics: [...planned.filter((topic) => !existing.has(topic.keyword)).map((topic) => ({ ...topic, id: crypto.randomUUID() })), ...current.topics] };
            })} />
          <TemplateSettings />
          {selectedCount > 0 && <div className="rounded-2xl border bg-white p-4">
            <h3 className="font-semibold">연재 순서</h3>
            <ol className="mt-2 divide-y">
              {publicationRows.filter((row) => row.series.id === activeId && row.status !== "발행 완료").map(({ topic }, index, queue) =>
                <li key={topic.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="min-w-0 grow">{index + 1}. {topic.title}</span>
                  {[-1, 1].map((delta) => <button key={delta} type="button" className="rounded border px-3 py-2 disabled:opacity-40"
                    disabled={!queue[index + delta]} onClick={() => {
                      const target = queue[index + delta]?.topic;
                      if (!target) return;
                      const order = queue.map((row) => row.topic.id);
                      [order[index], order[index + delta]] = [order[index + delta], order[index]];
                      const positions = new Map(order.map((id, position) => [id, Date.now() + position]));
                      updateActive((current) => ({ ...current, topics: current.topics.map((item) =>
                        positions.has(item.id) ? { ...item, queuedAt: positions.get(item.id) } : item) }));
                    }}>{delta < 0 ? "위로" : "아래로"}</button>)}
                  <button type="button" className="rounded bg-[#665174] px-3 py-2 text-white" onClick={() => selectForWriting(activeSeries, topic)}>글쓰기</button>
                </li>)}
            </ol>
          </div>}
          {researchingId === activeId && <p role="status" className="text-xs text-[#665174]">관련 검색어와 글감을 찾고 있어요.</p>}
          {researchStatus?.id === activeId && <p role="status" className="text-xs text-[#665174]">{researchStatus.message} 기본 추천 글감은 계속 사용할 수 있어요.</p>}
          {!!activeSeries.keywordSources?.length && <details className="text-xs text-[#665174]">
            <summary className="cursor-pointer">키워드 조사 출처</summary>
            <ul className="mt-2 space-y-2">{activeSeries.keywordSources.map(({ url, title }) => <li key={url}><a className="underline" href={url} target="_blank" rel="noreferrer">{title}</a></li>)}</ul>
          </details>}
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-semibold">주제별 글감</h3>
              <span className="text-xs text-[#665174]">발행 대기 {selectedCount}개</span>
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
                      const progress = postsByTopic.get(activeSeries.id + "/" + topic.id)?.status;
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
                              {(progress || topic.status !== "아이디어") && <span className="text-xs text-[#665869]">{progress || topic.status}</span>}
                              <p className="w-full leading-5 text-xs text-[#665869]">{topic.intent} · {topic.keywordMetrics?.source.trim() && topic.keywordMetrics.checkedOn && /^\d+$/.test(topic.keywordMetrics.monthly)
                                ? `월간 검색량 ${Number(topic.keywordMetrics.monthly).toLocaleString("ko-KR")} · ${topic.keywordMetrics.source} · ${topic.keywordMetrics.checkedOn}`
                                : "월간 검색량 미확인"}</p>
                              <details className="w-full text-xs text-[#665869]">
                                <summary className="w-fit cursor-pointer">조사 기준·관리</summary>
                                <p className="mt-2 leading-5">{topic.basis}</p>
                                {topic.roomId && <p className="mt-1 leading-5">객실 예약 결정에 직접 답하는 글감</p>}
                                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                                  {([["monthly", "월간 검색량"], ["source", "지표 출처"], ["checkedOn", "확인일"]] as const).map(([field, label]) =>
                                    <label key={field}>{label}<input className="mt-1 w-full rounded border p-2"
                                      type={field === "checkedOn" ? "date" : "text"} inputMode={field === "monthly" ? "numeric" : undefined}
                                      value={topic.keywordMetrics?.[field] || ""}
                                      onChange={(event) => {
                                        const value = event.target.value;
                                        updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id
                                          ? { ...item, keywordMetrics: { monthly: "", source: "", checkedOn: "", ...item.keywordMetrics, [field]: value } } : item) }));
                                      }} /></label>)}
                                </div>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <button onClick={() => moveTopic(topic.id, topics[index - 1]?.id || "")} disabled={index === 0} className="rounded-md border px-2 py-1.5 disabled:opacity-30">위로</button>
                                  <button onClick={() => moveTopic(topic.id, topics[index + 1]?.id || "")} disabled={index === topics.length - 1} className="rounded-md border px-2 py-1.5 disabled:opacity-30">아래로</button>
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
