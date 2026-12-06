"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { TemplateSettings } from "../components/travel-template";
import TripDashboard from "../components/trip-dashboard";
import { listDestinations, nhaTrang, type TripDestination } from "../components/trip-photo-library";
import { nhaTrangEditorialUpdates, nhaTrangTopics, travelStages } from "../components/nha-trang-plan";
import { validTravelUrl } from "../components/travel-writing";
import { buildEvidenceTopics, inferPreparationStage, topicKey, type SearchSignal, type ShoppingStatus, type TopicSource } from "./travel-topic-evidence";
import { buildHawaiiPlaceTopics, hawaiiPlanningKeyword } from "./hawaii-topic-plan";
import { buildPhuQuocTopics, isPhuQuoc } from "./phu-quoc-topic-plan";

import { buildMonthDecisionTopics, buildPartyRoomTopics, buildTravelPlan, companions, defaultMix, kinds, partyComposition, partyCountLabel, partyName, travelKindLabel, type Companion, type Kind, type Mix, type Trip } from "./travel-plan";
import { buildVerifiedBookingTopics, buildVerifiedStayComparison } from "./verified-booking-plan";
import { audiencePlanningBrief, buildAudienceSearchSubjects, buildAudienceTopicCandidates } from "./travel-audience-policy";
import { selectTravelTopicCandidates, travelResearchContext, travelTopicContextKey } from "./travel-topic-quality";
import { travelTrendBrief } from "./travel-trend-seed";
import { hasTopicKeyword } from "./travel-topic-board";
import { buildBlogDiscoveryQueries, normalizeBlogDiscovery, publicQuerySubjects, benchmarkQueries, relevantTravelSignals, type BlogDiscovery, type TopicReview } from "./travel-discovery-quality";
import { benchmarkTitleCounts } from "./benchmark-title-counts";
import { suggestedRegions } from "../components/trip-geography";
import { benchmarkPlanningBrief, buildFocusedTravelTopics, buildTravelFoundation, focusedSearchSubjects } from "./experience-topic-plan";
type Topic = { id: string; title: string; kind: Kind; status: "예정" | "완료"; note: string; stage?: string; generated?: boolean; edited?: boolean; priority?: boolean; queueBatch?: number; keyword?: string; reviewFocus?: string; search?: SearchSignal; evidence?: TopicSource[]; review?: TopicReview };
type ResearchSource = { url: string; title: string };
type Series = { id: string; title: string; region: string; topics: Topic[]; trip?: Trip; destinationId?: string; sources?: ResearchSource[]; signals?: SearchSignal[]; shoppingStatus?: ShoppingStatus; blogDiscovery?: BlogDiscovery[]; researchContext?: string; researchOutcome?: { at:string; status:"ok"|"unavailable"; message:string }; deletedTopicIds?: string[]; deletedTopicKeys?: string[] };
function excludeDeletedTopics(series: Series, topics = series.topics) {
  if (!series.deletedTopicIds?.length && !series.deletedTopicKeys?.length) return topics;
  const ids = new Set(series.deletedTopicIds);
  const keys = new Set(series.deletedTopicKeys);
  return topics.filter(topic => !ids.has(topic.id) && (topic.edited || !keys.has(topicKey(topic.keyword ?? topic.title))));
}

type Workspace = { series: Series[]; activeId: string; removedSeed?: boolean; queueBatch?: number; activityNotes?: Record<string, string> };

function projectActivity(workspace: Workspace, destinationId: string) {
  return workspace.activityNotes?.[destinationId] ??
    workspace.series.find(series => series.destinationId === destinationId && series.trip)?.trip?.details ?? "";
}

const storage = "pickmom-independent-travel-series-v1";
const authoringKinds = { information: "정보형", comparison: "비교형", reservation: "예약형" } as const;
const studioSeed: Series = {
  id: "studio-nha-trang",
  title: "나트랑 여행시리즈",
  region: nhaTrang.region,
  destinationId: nhaTrang.id,
  topics: nhaTrangTopics.map(([stage, title, kind], index) => {
    const id = `studio-${index + 1}`;
    const details = nhaTrangEditorialUpdates[id];
    return {
      id, title, kind: authoringKinds[kind], status: "예정", stage: travelStages[stage], priority: index < 15,
      note: details?.note ?? "실제 경험과 공식 자료를 구분하고 객실명, 비용, 골프장명은 확인 후 기록하세요.",
      keyword: details?.keyword, evidence: details?.evidence,
    };
  }),
};
const initial: Workspace = {
  activeId: studioSeed.id,
  series: [studioSeed],
};

function stageIndex(topic: Topic) {
  const exact = travelStages.findIndex(stage => stage === topic.stage);
  if (exact >= 0) return exact;
  const aliases: Record<string, number> = { "여행 시기·예산": 1, "항공·이동": 2, "숙소 선택": 3, "일정·현지 체험": 4, "출발 준비": 5 };
  if (topic.stage === "항공·이동" || topic.stage === "일정·현지 체험") return inferPreparationStage(topic.title, topic.keyword) ?? aliases[topic.stage];
  return (topic.stage ? aliases[topic.stage] : undefined) ?? inferPreparationStage(topic.title, topic.keyword);
}

const legacyFlightTopics = new Set([
  "plan-예약형-0", "plan-비교형-1", "decision-arrival-window", "decision-baggage-rule", "decision-flight-type",
]);

function classifyLegacyFlight(topic: Topic): Topic {
  return legacyFlightTopics.has(topic.id) && topic.generated && !topic.edited && topic.status !== "완료"
    ? { ...topic, kind: "정보형" }
    : topic;
}

function phuQuocTopicsFor(trip: Trip, signals: SearchSignal[] = []): Topic[] {
  return [...buildPhuQuocTopics(signals), ...buildAudienceTopicCandidates(trip), ...buildMonthDecisionTopics(trip)];
}

function refreshPhuQuocTopics(seriesId: string, trip: Trip, existing: Topic[], signals: SearchSignal[] = []): Topic[] {
  const curated = phuQuocTopicsFor(trip, signals);
  const existingById = new Map(existing.map(topic => [topic.id, topic]));
  const curatedIds = new Set(curated.map(topic => topic.id));
  const preserved = existing.filter(topic => !curatedIds.has(topic.id) && (
    topic.priority || topic.edited || topic.status === "완료" || (topic.id.startsWith("evidence-web-") && topic.evidence?.length) ||
    (!topic.generated && topic.id !== "stay-location" && !topic.id.startsWith("evidence-")) ||
    localStorage.getItem("pickmom-trip-studio-performance/" + seriesId + "/" + topic.id) !== null
  )).map(classifyLegacyFlight);
  return [...curated.map(topic => {
    const prior = existingById.get(topic.id);
    if (!prior) return topic;
    const search = topicKey(prior.search?.keyword ?? "") === topicKey(topic.keyword ?? "") ? prior.search : undefined;
    if (prior.edited || prior.priority || prior.status === "완료") {
      return { ...prior, reviewFocus: prior.title === topic.title ? topic.reviewFocus : undefined,
        search: prior.title === topic.title ? topic.search ?? search : prior.search };
    }
    return { ...topic, queueBatch: prior.queueBatch, search: topic.search ?? search };
  }), ...preserved];
}

function usesFocusedTopics(trip: Trip) {
  return Boolean(trip.hotel.trim() || trip.details.trim()) || (!isPhuQuoc(trip.region) && !buildHawaiiPlaceTopics(trip.region).length);
}

function refersToSelectedHotel(trip: Trip, value: string) {
  const hotel = trip.hotel.trim();
  if (!hotel) return true;
  const comparable = (text: string) => topicKey(text).replace(/풀만|pullman/gi, "pullman");
  const region = comparable(trip.region);
  const tokens = comparable(hotel).replaceAll(region, "").replace(/리조트|호텔|비치|resort|hotel|beach/g, "");
  return tokens.length > 1 ? comparable(value).includes(tokens) : comparable(value).includes(comparable(hotel));
}

function refreshFocusedTopics(seriesId: string, trip: Trip, previous: Topic[], researched: Topic[] = [], signals: SearchSignal[] = [], reuseResearch = true): Topic[] {
  const protectedTopics = previous.filter(topic => topic.edited || topic.priority || topic.status === "완료" ||
    topic.queueBatch || localStorage.getItem("pickmom-trip-studio-performance/" + seriesId + "/" + topic.id) !== null);
  const size = trip.travelers[0] ? partyComposition[trip.travelers[0]] : undefined;
  const namedStay: Topic[] = trip.hotel.trim() ? [
    ...buildPartyRoomTopics(trip),
    ...buildEvidenceTopics(trip.hotel, trip.region, signals, size?.adults, size?.children),
  ] : [];
  const localTopics = buildFocusedTravelTopics(trip, signals).filter(topic => topic.id !== "experience-arrival");
  const foundation = buildTravelFoundation(trip);
  const web = [...researched, ...(reuseResearch ? previous.filter(topic => topic.id.startsWith("evidence-web-")) : [])];
  const approvedResearch = web.filter(topic => topic.review?.version===1 && Boolean(topic.evidence?.some(source=>validTravelUrl(source.url))));
  /* Legacy static booking candidates are not allowed to restrict reviewed regional discovery. */
  const reviewedRegional: Topic[] = isPhuQuoc(trip.region) ? buildPhuQuocTopics(signals) : buildHawaiiPlaceTopics(trip.region, signals);
  const verified = [...namedStay, ...buildVerifiedBookingTopics(trip, Boolean(size?.children)), ...reviewedRegional].filter(topic => topic.kind === "예약형" && topic.evidence?.length &&
    refersToSelectedHotel(trip, topic.title + " " + (topic.keyword ?? "")));
  const otherResearch = approvedResearch;
  const bookingContext = [trip.season.trim(), trip.travelers.map(partyCountLabel).join(" / ")].filter(Boolean).join(" · ");
  const rooms = bookingContext && trip.hotel.trim() ? verified.map((topic, index) => ({
    ...topic,
    title: index === 0 && trip.season.trim() ? trip.season.trim() + " " + topic.title : topic.title,
    reviewFocus: bookingContext + " 기준으로 확인해요. " + (topic.reviewFocus ?? topic.note),
  })) : verified;
  const seasonal = buildMonthDecisionTopics({ ...trip, details: "" }).filter(topic =>
    topic.id !== "month-transport" || !trip.itinerary?.length,
  );
  const candidates: Topic[] = [...rooms, ...buildVerifiedStayComparison(trip), ...buildAudienceTopicCandidates(trip), ...foundation, ...seasonal, ...localTopics, ...otherResearch];
  return [...protectedTopics, ...selectTravelTopicCandidates(trip, candidates, protectedTopics)];
}

function qualityCheckedTopics(seriesId: string, trip: Trip, topics: Topic[]) {
  const protectedTopics = topics.filter(topic => topic.edited || topic.priority || topic.status === "완료" || topic.queueBatch ||
    localStorage.getItem("pickmom-trip-studio-performance/" + seriesId + "/" + topic.id) !== null);
  const protectedIds = new Set(protectedTopics.map(topic => topic.id));
  return [...protectedTopics, ...selectTravelTopicCandidates(trip, topics.filter(topic => !protectedIds.has(topic.id)), protectedTopics)];
}

function appendResearchTopics(existing: Topic[], discovered: Topic[], seriesId: string) {
  const result = [...existing];
  for (const topic of discovered) {
    const index = result.findIndex(item => item.id === topic.id || topicKey(item.title) === topicKey(topic.title) ||
      Boolean(item.keyword && topic.keyword && topicKey(item.keyword) === topicKey(topic.keyword)));
    if (index < 0) {
      result.push(topic);
    } else {
      const prior = result[index];
      if (!prior.edited && !prior.priority && !prior.queueBatch && prior.status !== "완료" && localStorage.getItem("pickmom-trip-studio-performance/" + seriesId + "/" + prior.id) === null) result[index] = topic.review ? { ...topic,id:prior.id } : {
        ...prior, search: topic.search ?? prior.search, evidence: topic.evidence?.length ? topic.evidence : prior.evidence,
        keyword: prior.keyword ?? topic.keyword,
      };
    }
  }
  return result;
}
const panel = "rounded-2xl border border-[#e6dfe9] bg-white";
const field = "mt-1 w-full rounded-lg border border-[#d8cedd] bg-white px-3 py-2.5 text-sm";
const primary = "rounded-lg bg-[#604773] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4e375f]";
const secondary = "rounded-lg border border-[#d8cedd] px-3 py-2.5 text-sm font-medium text-[#604773] hover:bg-[#f6f1f8] disabled:opacity-35";

function MixFields({ mix, setMix }: { mix: Mix; setMix: (mix: Mix) => void }) {
  const total = kinds.reduce((sum, kind) => sum + mix[kind], 0);
  return <fieldset className="rounded-xl border border-[#e6dfe9] p-3">
    <legend className="px-1 text-sm font-semibold">글 유형별 목표 편수</legend>
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {kinds.map((kind) => <label key={kind} className="text-sm">{travelKindLabel(kind)}<input type="number" min={0} max={6} step={1} className={field} value={mix[kind]}
        onChange={(event) => setMix({ ...mix, [kind]: Math.max(0, Math.min(6, Math.trunc(Number(event.target.value) || 0))) })} />
        <span className="mt-1 block text-xs text-[#6e6175]">{total ? Math.round(mix[kind] * 100 / total) : 0}%</span></label>)}
    </div>
    <p className="mt-2 text-xs text-[#6e6175]">총 {total}편 · 유형별 최대 6편</p>
  </fieldset>;
}

export default function IndependentTravelSeries() {
  const [workspace, setWorkspace] = useState(initial);
  const currentWorkspace = useRef(initial);
  const [researchStatus, setResearchStatus] = useState<Record<string, string>>({});
  const pendingResearch = useRef(new Set<string>());
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<"series" | "templates">("series");
  const [studio, setStudio] = useState(true);
  const [project, setProject] = useState<TripDestination>();
  const [seriesForm, setSeriesForm] = useState(false);
  const [travelers, setTravelers] = useState<Companion[]>([]);
  const [newMix, setNewMix] = useState<Mix>(defaultMix);
  const [ratioOpen, setRatioOpen] = useState(false);
  const [ratio, setRatio] = useState<Mix>(defaultMix);
  const [topicForm, setTopicForm] = useState<"new" | Topic>();
  const [filter, setFilter] = useState<"전체" | Topic["status"]>("전체");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storage);
      if (saved) {
        const old = JSON.parse(saved) as Workspace;
        const seeded = old.removedSeed || old.series.some(item => item.id === studioSeed.id) ? old.series : [studioSeed, ...old.series];
        const next = { ...old, series: seeded.map(series => {
          if (series.id === studioSeed.id) return { ...series, topics: series.topics.map(topic => {
            const update = nhaTrangEditorialUpdates[topic.id];
            if (!update || update.prior !== topic.title || topic.edited || topic.status === "완료") return topic;
            const revised = studioSeed.topics.find(item => item.id === topic.id);
            return revised ? { ...topic, title: revised.title, kind: revised.kind, note: revised.note, keyword: revised.keyword, evidence: revised.evidence } : topic;
          }) };
          return series;
        }) };
        currentWorkspace.current = next;
        setWorkspace(next);
      }
    } catch {
      setNotice("저장된 연재를 불러오지 못했어요.");
    }
    setReady(true);
    let active = true;
    void listDestinations().then(destinations => {
      if (!active) return;
      const parent = destinations.find(item => item.country === "미국" && item.region === "하와이" &&
        destinations.some(child => child.parentId === item.id));
      const current = currentWorkspace.current;
      let changed = false;
      const series = current.series.map(entry => {
        const destination = destinations.find(item => item.id === entry.destinationId);
        if (!entry.trip || !destination) return entry;
        const parent = destinations.find(item => item.id === destination.parentId);
        const trip = { ...entry.trip, itinerary: destination.itinerary ?? entry.trip.itinerary,
          routeOrigin: parent?.itinerary?.length ? undefined : entry.trip.routeOrigin };
        // Reload existing projects without automatically regenerating static fallback topics.
        const refreshed = entry.topics.map(classifyLegacyFlight);
        const topics = excludeDeletedTopics(entry, qualityCheckedTopics(entry.id, trip, refreshed));
        if (JSON.stringify(topics) === JSON.stringify(entry.topics) && trip.routeOrigin === entry.trip.routeOrigin && JSON.stringify(trip.itinerary) === JSON.stringify(entry.trip.itinerary)) return entry;
        changed = true;
        return { ...entry, trip, topics };
      });
      for (const destination of destinations.filter(item => item.itinerary?.length)) {
        if (series.some(item => item.destinationId === destination.id)) continue;
        const trip: Trip = { region: destination.region, itinerary: destination.itinerary, travelers: [], season: "", hotel: "", details: "" };
        series.push({ id: crypto.randomUUID(), title: destination.region + " 공통 글감", region: destination.region,
          destinationId: destination.id, trip, topics: buildTravelFoundation(trip) });
        changed = true;
      }
      if (parent && !series.some(item => item.destinationId === parent.id)) {
        const trip: Trip = { region: parent.region, travelers: [], hotel: "", details: "", season: "" };
        series.push({
          id: crypto.randomUUID(), title: "하와이 공통 여행 글감", destinationId: parent.id,
          region: parent.region, trip, topics: buildHawaiiPlaceTopics(parent.region),
        });
        changed = true;
      }
      if (!changed) return;
      const next = { ...current, series };
      localStorage.setItem(storage, JSON.stringify(next));
      currentWorkspace.current = next;
      setWorkspace(next);
    }).catch(() => setNotice("추가 글감을 브라우저에 저장하지 못했어요."));
    return () => { active = false; };
  }, []);

  const visibleSeries = project ? workspace.series.filter(item => item.destinationId === project.id) : workspace.series;
  const active = visibleSeries.find((item) => item.id === workspace.activeId);
  const count = visibleSeries.reduce((sum, item) => sum + item.topics.length, 0);
  const completed = visibleSeries.reduce((sum, item) => sum + item.topics.filter((topic) => topic.status === "완료").length, 0);
  const topics = active?.topics || [];
  const plannedMix = Object.fromEntries(kinds.map((kind) => [kind, topics.filter((topic) => topic.kind === kind).length])) as Mix;
  const visible = filter === "전체" ? topics : topics.filter((topic) => topic.status === filter);

  function save(next: Workspace) {
    try {
      next = { ...next, series: next.series.map(entry => ({ ...entry, topics: excludeDeletedTopics(entry) })) };
      localStorage.setItem(storage, JSON.stringify(next));
      currentWorkspace.current = next;
      setWorkspace(next);
      setNotice("");
      return true;
    } catch {
      setNotice("브라우저에 저장하지 못했어요. 입력 내용을 확인한 뒤 다시 시도해 주세요.");
      return false;
    }
  }

  function setTopicsQueued(ids: string[], priority: boolean) {
    const current = currentWorkspace.current;
    const pending = new Set(ids);
    const queueBatch = (current.queueBatch ?? 0) + 1;
    const series = current.series.map(entry => {
      const topics = entry.topics.map(topic => {
        const id = entry.id + "/" + topic.id;
        if (!pending.has(id) || topic.status === "완료") return topic;
        pending.delete(id);
        return { ...topic, priority, queueBatch: priority ? queueBatch : topic.queueBatch };
      });
      return topics.some((topic, index) => topic !== entry.topics[index]) ? { ...entry, topics } : entry;
    });
    return ids.length > 0 && pending.size === 0 && save({ ...current, series, queueBatch: priority ? queueBatch : current.queueBatch });
  }

  function deleteTopics(ids: string[]) {
    const current = currentWorkspace.current;
    const pending = new Set(ids);
    const series = current.series.map(entry => {
      const removed = entry.topics.filter(topic => !topic.priority && topic.status !== "완료" && pending.delete(entry.id + "/" + topic.id));
      if (!removed.length) return entry;
      return { ...entry,
        deletedTopicIds: [...new Set([...(entry.deletedTopicIds ?? []), ...removed.map(topic => topic.id)])],
        deletedTopicKeys: [...new Set([...(entry.deletedTopicKeys ?? []), ...removed.map(topic => topicKey(topic.keyword ?? topic.title))])],
      };
    });
    return ids.length > 0 && pending.size === 0 && save({ ...current, series });
  }

  function createDestinationPlan(destination: TripDestination, trip: Trip, linkedGroup = Boolean(destination.parentId)) {
    if (!ready) return false;
    const current = currentWorkspace.current;
    const existing = trip.itinerary?.length ? current.series.find(entry => entry.destinationId === destination.id) : undefined;
    const seriesId = existing?.id ?? crypto.randomUUID();
    const sameResearch = existing?.researchContext === travelResearchContext(trip);
    const initialTopics = usesFocusedTopics(trip)
      ? refreshFocusedTopics(seriesId, trip, existing?.topics ?? [], [], sameResearch ? existing?.signals : [], sameResearch)
      : isPhuQuoc(destination.region) ? phuQuocTopicsFor(trip) : [...buildHawaiiPlaceTopics(trip.region), ...buildAudienceTopicCandidates(trip)];
    const series: Series = { ...existing, id: seriesId, title: destination.region + " 여행 글감", region: destination.region, destinationId: destination.id, trip, topics: qualityCheckedTopics(seriesId, trip, initialTopics),
      signals: sameResearch ? existing?.signals : undefined, shoppingStatus: sameResearch ? existing?.shoppingStatus : undefined, sources: sameResearch ? existing?.sources : undefined, researchOutcome:sameResearch?existing?.researchOutcome:undefined, researchContext: sameResearch ? existing?.researchContext : undefined };
    if (!save({
      ...current, series: [series, ...current.series.filter(entry => entry.id !== seriesId)], activeId: seriesId,
      activityNotes: { ...current.activityNotes, [destination.id]: trip.details },
    })) return false;
    void researchDestination(destination, seriesId, trip, linkedGroup);
    return true;
  }

  function deleteDestinationPlan(destination: TripDestination) {
    const current = currentWorkspace.current;
    const remaining = current.series.filter(series => series.destinationId !== destination.id);
    const activeId = remaining.some(series => series.id === current.activeId) ? current.activeId : remaining[0]?.id ?? "";
    const activityNotes = { ...current.activityNotes };
    delete activityNotes[destination.id];
    if (!save({ ...current, series: remaining, activeId, activityNotes, removedSeed: current.removedSeed || destination.id === nhaTrang.id })) return false;
    try {
      localStorage.removeItem("pickmom-trip-notes/" + destination.id);
      for (const series of current.series.filter(item => item.destinationId === destination.id)) {
        for (const topic of series.topics) localStorage.removeItem("pickmom-trip-studio-performance/" + series.id + "/" + topic.id);
      }
      return true;
    } catch {
      return false;
    }
  }

  function saveProjectActivity(destination: TripDestination, text: string) {
    const current = currentWorkspace.current;
    const details = text.trim();
    const entry = current.series.find(series => series.destinationId === destination.id && series.trip);
    const trip = entry?.trip ? { ...entry.trip, details } : undefined;
    const series = entry && trip ? current.series.map(item => item.id !== entry.id ? item : {
      ...item, trip, signals: undefined, shoppingStatus: undefined, sources: undefined, blogDiscovery:undefined, researchContext: undefined, researchOutcome:undefined,
      topics: usesFocusedTopics(trip) ? refreshFocusedTopics(item.id, trip, item.topics, [], [], false) : qualityCheckedTopics(item.id, trip, item.topics),
    }) : current.series;
    const saved = save({ ...current, series, activityNotes: { ...current.activityNotes, [destination.id]: details } });
    if (saved && entry && trip) void researchDestination(destination, entry.id, trip);
    return saved;
  }

  async function researchDestination(destination: TripDestination, id: string, trip: Trip, linkedGroup = Boolean(destination.parentId)) {
    if (pendingResearch.current.has(id)) return;
    pendingResearch.current.add(id);
    const updateStatus = (message: string) => setResearchStatus(previous => ({ ...previous, [destination.id]: message }));
    updateStatus("실제 검색 제안과 웹 출처를 확인하고 있어요.");
    try {
      const focused = usesFocusedTopics(trip);
      let publicSubjects=focusedSearchSubjects(trip.details);
      if(trip.details.trim()){
        try{
          const planned=await fetch("/api/openai/travel-research",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(15000),body:JSON.stringify({mode:"query-plan",query:JSON.stringify({country:destination.country,region:destination.region,audience:trip.travelers,details:trip.details})})});
          if(planned.ok)publicSubjects=[...new Set([...publicQuerySubjects(await planned.json()),...publicSubjects])].slice(0,4);
        }catch{/* Continue with actual general search and explicit known public subjects. */}
      }
      const subjects = buildAudienceSearchSubjects(trip, publicSubjects);
      const keywordQuery = new URLSearchParams({ region: destination.region, country: destination.country, hotel: trip.hotel });
      if (focused || subjects.length > 0) keywordQuery.set("focused", "1");
      for (const subject of subjects) keywordQuery.append("subject", subject);
      const [keywordResult] = await Promise.allSettled([fetch("/api/travel-keywords?" + keywordQuery)]);
      const keywordAvailable=keywordResult.status==="fulfilled"&&keywordResult.value.ok;
      const keywordData = keywordAvailable ? await keywordResult.value.json() as { signals?: SearchSignal[]; shoppingStatus?: ShoppingStatus } : undefined;
      const rawSignals = keywordData?.signals ?? [];
      const regionalCounts=benchmarkTitleCounts[trip.region];
      const counts=regionalCounts?.some(n=>n>0)?regionalCounts:benchmarkTitleCounts[destination.country];
      const queries=[...buildBlogDiscoveryQueries(trip,rawSignals,publicSubjects).map(query=>({query,author:undefined as string|undefined})),...benchmarkQueries(trip.region,counts)];
      const blogDiscovery=await Promise.all(queries.map(async({query,author},index)=>{
        const benchmark={author,region:trip.region,hotel:trip.hotel,aliases:destination.scope==="country"?suggestedRegions(destination.country):[]};
        try{const response=await fetch("/api/naver/blog-search?"+new URLSearchParams({query}),{signal:AbortSignal.timeout(8000)});return normalizeBlogDiscovery(query,index,response.ok?await response.json():null,benchmark);}catch{return normalizeBlogDiscovery(query,index,null,benchmark);}
      }));
      const blogSamples=blogDiscovery.flatMap(item=>item.samples);
      const observed=relevantTravelSignals(trip,rawSignals,blogSamples,publicSubjects);
      const shoppingSignals = observed.filter(signal => signal.provider === "naver-shopping").slice(0, 5);
      const inboundSignals = observed.filter(signal => signal.market === "inbound").slice(0, 12);
      const generalSignals = observed.filter(signal => signal.provider !== "naver-shopping" && !signal.market);
      const searchSignals = [...generalSignals.slice(0, 40 - shoppingSignals.length - inboundSignals.length), ...inboundSignals, ...shoppingSignals];
      updateStatus("연관검색어와 블로그 검색 결과를 바탕으로 지역·독자 적합성을 검수하고 있어요.");
      const [webResult] = await Promise.allSettled([
        fetch("/api/openai/travel-research", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "focused-topics", searchSignals, blogSamples, query: [
          destination.scope === "country" ? "국가 전체 여행 " + destination.country + ". 지역별 여행 거점, 교통 동선과 하위 지역별 비교 주제를 조사." : "여행지 " + destination.country + " " + destination.region,
          "기본 원칙: 현재 실제 검색 관심도를 먼저 조사하고 지역 고유의 인기 소재를 자동 발굴. 독자, 숙소, 추가 요청은 선택 사항이며 입력하지 않아도 조사. 직접 방문 경험은 확인된 메모 외에 창작하지 마세요.",
          "추가 요청 또는 직접 경험 메모(확인 전 실제 경험으로 단정하지 않음) " + (trip.details || "미입력. 최신 검색 관심 소재를 자동 발굴."),
          "구성원 " + (trip.travelers.map(member => partyName(member) + " (" + partyCountLabel(member) + ")").join(", ") || "미정"),
          "성인 3명 또는 성인 4명 이상이면 성인 정원, 실제 침대, 추가 침대, 대형 객실과 복수 객실 비교를 우선하세요. 입력 인원은 여행 일행 기준이며 숙소 정원이나 아동 나이는 공식 확인 전 단정하지 마세요.",
          trip.hotel ? "지정 숙소 " + trip.hotel + ". 이 숙소는 실제 경험 및 우선 조사 대상입니다. 다른 지역 대표 소재와 투어·교통·여행상품도 검색 근거에 따라 조사하세요. 지정 숙소 후기는 다른 호텔로 대체하지 마세요." : "숙소 미정. 검색 수요와 지역 특성에 따라 구체적인 주제를 조사하며 숙소 중심으로 제한하지 마세요.",
          trip.season ? "여행 예정 월 " + trip.season + ". 해당 월의 운영 일정, 도보·차량 이동, 공휴일·행사, 예약 및 취소 조건을 공식 출처로 확인해 구체적인 글감으로 만들고, 촬영은 일몰과 우천 대안까지 확인하세요. 지역별 교통편과 렌터카 조건은 해당하는 경우에만 다루며 날짜·요금·기상은 확인 전 단정하지 마세요." : "",
          trip.itinerary?.length ? "공통 여행 일정 " + trip.itinerary.join(" → ") + ". 지역 간 이동은 공통 일정에만 생성하세요." : "",
          ...(inboundSignals.length ? ["Google 영어 방한 검색어는 별도의 해외 독자용 글감으로 검토. 실제 검색된 영어 키워드를 보존하고 제목은 영어로 작성. 공항 이동, 숙소 위치, 교통패스·eSIM·체험 예약은 공식 근거가 있을 때만 제안. 한국어 검색 근거를 영어 글감의 수요 근거로 사용하지 마세요."] : []),
          benchmarkPlanningBrief(trip, destination.country),
          travelTrendBrief(trip.trend),
          audiencePlanningBrief(trip),
          focused ? "현재 검색 관심도가 높은 실제 소재를 먼저 조사하고, 추가 메모는 관련 단계에 보강하세요. 글 유형은 수요와 근거에 따라 결정하세요. 확인된 수요·상품이 부족하면 정보형과 비교형을 제안하거나 부족한 근거를 표시하세요. 실제 상품명과 독자의 주요 검색 의도를 제목의 핵심으로 잡고 객실명·침대·정원·뷰·조식·추가 비용 등은 같은 검색 목적이면 본문에 묶으세요. 메모에 없는 특화 활동과 시즌 행사도 실제 지역 관련 검색 근거 및 운영 출처가 있는 경우 별도 발견 후보로 제안하세요. 근거가 없으면 적게 추천하세요. 모르는 상품과 일정을 만들어 채우지 말고 글감에 필요한 입력이나 검증 항목을 명시하세요. 장소·서비스·상품명을 출처에서 확인하고, 같은 의도는 한 편만 만드세요. 본문 세부 확인 사항은 별도 글감을 강제로 만들지 마세요." : "",
          "주제마다 하나의 구매 결정 질문을 해결하세요. 객실 정원·침대 질문은 한 편으로 묶고, 총액 또는 조식, 위치 또는 이동, 실제 대안 비교는 독립 검색 목적이 있을 때만 별개로 구성하세요. 숙소를 지정했더라도 지역 대표 소재와 실제 검색 질문을 발견하세요.",
        ].join("\n") }),
        }),
      ]);
      const data = webResult.status === "fulfilled" && webResult.value.ok
        ? await webResult.value.json() as { sources: ResearchSource[]; topics: { group: keyof typeof authoringKinds; keyword: string; title: string; intent: string; source?: ResearchSource; review?: TopicReview }[]; reviewStatus?: string; rejectedCount?: number }
        : undefined;
      const apiError=webResult.status==="fulfilled"&&webResult.value.status===503?"OpenAI API 키 또는 서버 설정을 확인해 주세요.":!data?"AI 글감 생성 응답을 받지 못했어요.":data.reviewStatus!=="ok"?"AI 시리즈 편집 검수가 완료되지 않았어요.":"";
      const sources = (data?.sources ?? []).filter(source => validTravelUrl(source.url));
      const current = currentWorkspace.current;
      const target = current.series.find(item => item.id === id);
      if (!target) return;
      if (!target.trip || travelResearchContext(target.trip) !== travelResearchContext(trip)) {
        updateStatus("최신 여행 기록을 저장했어요.");
        return;
      }
      const context = travelResearchContext(trip);
      const sameContext = target.researchContext === context;
      const signals = keywordAvailable ? observed : sameContext ? (target.signals ?? []) : [];
      const webTopics = sources.length ? (data?.topics ?? []).flatMap((topic): Topic[] => {
        const search = signals.find(signal => topicKey(signal.keyword) === topicKey(topic.keyword));
        const source = topic.source && validTravelUrl(topic.source.url) ? topic.source : undefined;
        if(!source||topic.review?.version!==1||!topic.review.seriesReviewed||!topic.review.articleKey)return [];
        if (!authoringKinds[topic.group] || !topicKey(topic.title)) return [];
        return [{
          id: "evidence-web-" + topicKey(topic.keyword).slice(0, 100), title: topic.title, keyword: search?.keyword ?? topic.keyword,
          search, kind: authoringKinds[topic.group], status: "예정", note: topic.intent, evidence: [source], review:{...topic.review,contextKey:travelTopicContextKey(trip)}, generated:true,
          stage: travelStages[inferPreparationStage(topic.title, topic.keyword) ?? (topic.group === "reservation" ? 3 : 6)],
        }];
      }) : [];
      // Preserve previous work, but do not treat a previous recommendation as freshly reviewed.
      const prior=target.topics.map(topic=>{
        const protectedWork=topic.edited||topic.priority||topic.queueBatch||topic.status==="완료"||localStorage.getItem("pickmom-trip-studio-performance/"+target.id+"/"+topic.id)!==null;
        return !protectedWork&&topic.review?.seriesReviewed?{...topic,review:{...topic.review,seriesReviewed:false}}:topic;
      });
      const refreshed = appendResearchTopics(prior,webTopics,target.id);
      const topics = excludeDeletedTopics(target, qualityCheckedTopics(target.id, trip, refreshed));
      const researchOutcome={at:new Date().toISOString(),status:apiError?"unavailable" as const:"ok" as const,message:apiError?`AI 추천 생성 실패 · ${apiError} 검색어와 BP 표본은 별도로 확인할 수 있어요.`:`시리즈 편집 검수 완료 · 신규 검수 통과 ${webTopics.length}편`};
      const saved = save({ ...current, series: current.series.map(item => item.id === id ? { ...item, signals, shoppingStatus: keywordData?.shoppingStatus ?? (sameContext ? item.shoppingStatus : undefined), blogDiscovery, sources: sources.length ? sources : sameContext ? item.sources : undefined, researchContext: context, researchOutcome, topics } : item) });
      const matched = topics.filter(topic => topic.search).length;
      const verifiedBookings = topics.filter(topic => topic.kind === "예약형" && topic.evidence?.length).length;
      const pending = topics.filter(topic => !topic.search && !topic.evidence?.length).length;
      const quotaNote = " · 근거가 부족하면 편수를 채우지 않아요";
      const blogCount=blogSamples.length;
      const approved=topics.filter(topic=>topic.review?.demand==="observed"&&topic.review.seriesReviewed).length;
      const reviewNote=data?.reviewStatus==="ok"?` · 검색 근거 검수 통과 ${approved}편 · 이번 검수 제외 ${data.rejectedCount??0}편`:" · 신규 웹 글감 검수 미완료";
      updateStatus(saved ? `${researchOutcome.message} · 총 ${topics.length}편 · 검색 신호 연결 ${matched}편 · 출처 링크가 있는 예약형 ${verifiedBookings}편 · 검색/출처 미확보 ${pending}편${quotaNote}. 검색 제안은 검색량이 아닙니다. · 블로그 정확도순 표본 ${blogCount}건${blogCount?"":"(미확보)"}${reviewNote}${data ? "" : " 웹 조사 응답을 받지 못했어요."}` : "웹 조사 결과를 저장할 수 없었어요.");
    } catch {
      updateStatus("웹 조사 결과를 불러올 수 없었어요. 기존 글감은 계속 볼 수 있어요.");
    } finally {
      pendingResearch.current.delete(id);
      const latest = currentWorkspace.current.series.find(item => item.id === id)?.trip;
      if (latest && travelResearchContext(latest) !== travelResearchContext(trip)) void researchDestination(destination, id, latest, linkedGroup);
    }
  }

  function updateTopics(next: Topic[]) {
    return save({ ...workspace, series: workspace.series.map((item) => item.id === active?.id ? { ...item, topics: next } : item) });
  }

  function addSeries(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = String(values.get("title")).trim();
    const region = project?.region ?? String(values.get("region")).trim();
    if (!title || !region) return;
    if (kinds.every((kind) => newMix[kind] === 0)) {
      setNotice("글 유형의 편수를 한 편 이상 지정해 주세요.");
      return;
    }
    const trip: Trip = {
      region, travelers, season: String(values.get("season") || "").trim(),
      hotel: String(values.get("hotel") || "").trim(), details: String(values.get("details") || "").trim(),
    };
    const series: Series = { id: crypto.randomUUID(), title, region, trip, destinationId: project?.id, topics: selectTravelTopicCandidates(trip, [...buildPartyRoomTopics(trip), ...buildAudienceTopicCandidates(trip), ...buildTravelPlan(trip, newMix)]) };
    if (save({ ...workspace, series: [series, ...workspace.series], activeId: series.id })) {
      setSeriesForm(false);
      setTravelers([]);
      setNewMix(defaultMix);
      setRatioOpen(false);
      setTopicForm(undefined);
      setFilter("전체");
    }
  }

  function saveTopic(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = String(values.get("title")).trim();
    const kind = String(values.get("kind")) as Kind;
    const existing = topicForm && topicForm !== "new" ? topicForm : undefined;
    if (!title || !kinds.includes(kind)) return;
    if (topics.some((topic) => topic.id !== existing?.id && topic.title.normalize("NFKC").replace(/\s+/g, "").toLowerCase() === title.normalize("NFKC").replace(/\s+/g, "").toLowerCase())) {
      setNotice("이 시리즈에 같은 제목의 글감이 있어요.");
      return;
    }
    const topic: Topic = { id: existing?.id || crypto.randomUUID(), title, kind, status: existing?.status || "예정", edited: true, keyword: existing?.keyword, search: existing?.search, evidence: existing?.evidence,
      stage: String(values.get("stage") || "") || existing?.stage, priority: values.has("priority"), queueBatch: existing?.queueBatch, note: String(values.get("note")).trim() };
    if (updateTopics(existing ? topics.map((item) => item.id === existing.id ? topic : item) : [...topics, topic])) {
      setTopicForm(undefined);
      if (!existing) {
        setFilter("전체");
      }
    }
  }

  function applyRatio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active?.trip) return;
    const preserved = topics.filter((topic) => !topic.generated || topic.status === "완료");
    const preservedCounts = Object.fromEntries(kinds.map((kind) => [kind, preserved.filter((topic) => topic.kind === kind).length])) as Mix;
    if (kinds.some((kind) => ratio[kind] < preservedCounts[kind]) || kinds.every((kind) => ratio[kind] === 0)) {
      setNotice("직접 추가·수정했거나 완료한 글감의 편수 이상으로 지정해 주세요.");
      return;
    }
    const remaining = Object.fromEntries(kinds.map((kind) => [kind, ratio[kind] - preservedCounts[kind]])) as Mix;
    const planned = buildTravelPlan(active.trip, remaining, new Set(preserved.map((topic) => topic.id)));
    const plannedById = new Map(planned.map((topic) => [topic.id, topic]));
    const retained = topics.filter((topic) => preserved.includes(topic) || plannedById.has(topic.id));
    const known = new Set(retained.map((topic) => topic.id));
    if (updateTopics(preserved.length ? [...retained, ...planned.filter((topic) => !known.has(topic.id))] : planned)) {
      setRatioOpen(false);
      setFilter("전체");
    }
  }

  function shift(id: string, delta: number) {
    const index = topics.findIndex((topic) => topic.id === id);
    if (index < 0 || !topics[index + delta]) return;
    const next = [...topics];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    updateTopics(next);
  }

  function addTopicForDestination(item: TripDestination, topic: Topic) {
    const current = currentWorkspace.current;
    const matchingSeries = current.series.filter(series => series.destinationId === item.id);
    if (matchingSeries.some(series => series.topics.some(existing => topicKey(existing.title) === topicKey(topic.title)))) {
      return "이 여행지에 같은 제목의 글감이 있어요.";
    }
    const first = matchingSeries[0];
    const series = first
      ? current.series.map(entry => entry.id === first.id ? { ...entry, topics: [...entry.topics, topic] } : entry)
      : [{ id: crypto.randomUUID(), title: item.region + " 여행 글감", region: item.region, destinationId: item.id, topics: [topic] }, ...current.series];
    return save({ ...current, series }) ? undefined : "브라우저에 저장하지 못했어요. 다시 시도해 주세요.";
  }

  function addKeywordForDestination(destination:TripDestination,signal:SearchSignal){
    const current=currentWorkspace.current;
    const entries=current.series.filter(s=>s.destinationId===destination.id);
    if(hasTopicKeyword(entries.flatMap(s=>s.topics),signal.keyword))return "이미 등록된 키워드예요.";
    const keyword=signal.keyword.trim().slice(0,150);
    if(!keyword||!entries.some(s=>s.signals?.some(item=>topicKey(item.keyword)===topicKey(keyword))))return "현재 검색 결과에서 키워드를 확인할 수 없어요.";
    return addTopicForDestination(destination,{id:crypto.randomUUID(),title:keyword,keyword,search:signal,kind:"정보형",status:"예정",edited:true,note:signal.market === "inbound" ? "영어권 방한 여행자를 위한 조사 후보. 영어 검색어를 유지하고 이용 조건은 공식 출처로 확인하세요." : signal.provider === "naver-shopping" ? "네이버 쇼핑 클릭 신호가 확인된 조사 후보. 실제 상품과 예약 조건은 별도로 확인하세요." : "실제 검색어에서 선택한 조사 후보. 제목과 글 유형, 지역·독자 적합성 및 공식 근거는 작성 전 확인하세요.",stage:travelStages[inferPreparationStage(keyword)??6]});
  }
  function researchExistingDestination(destination:TripDestination){
    const current=currentWorkspace.current;
    const entry=current.series.find(s=>s.destinationId===destination.id&&s.trip)??current.series.find(s=>s.destinationId===destination.id);
    if(!entry||pendingResearch.current.has(entry.id))return;
    const trip=entry.trip??{region:destination.region,travelers:[],hotel:"",season:"",details:projectActivity(current,destination.id)};
    if(!entry.trip&&!save({...current,series:current.series.map(s=>s.id===entry.id?{...s,trip}:s)}))return;
    void researchDestination(destination,entry.id,trip);
  }
  const edited = topicForm && topicForm !== "new" ? topicForm : undefined;
  const linked = (item: TripDestination) => workspace.series.filter(series => series.destinationId === item.id);
  if (studio) return <main className="min-h-screen bg-[#f1f6fc] px-4 py-6 text-slate-900 sm:px-7 sm:py-10">
    <TripDashboard
      topicsFor={item => linked(item).flatMap(series => series.topics.map(topic => ({
        id: series.id + "/" + topic.id, title: topic.title, kind: topic.kind, intent: topic.note, reviewFocus: topic.reviewFocus, keyword: topic.keyword ?? hawaiiPlanningKeyword(topic.id), search: topic.search, evidence: topic.evidence, review:topic.review,
        stage: stageIndex(topic), queueBatch: topic.queueBatch, status: topic.status === "완료" ? "발행 완료" : topic.priority ? "작성 예정" : "아이디어",
      })))}
      publishedFor={item => linked(item).reduce((sum, series) => sum + series.topics.filter(topic => topic.status === "완료").length, 0)}
      onCreatePlan={createDestinationPlan}
      hasPlan={item => currentWorkspace.current.series.some(series => series.destinationId === item.id)}
      onSetQueued={setTopicsQueued}
      onAddKeyword={addKeywordForDestination}
      onResearch={researchExistingDestination}
      onDeletePlan={deleteDestinationPlan}
      activityFor={item => projectActivity(workspace, item.id)}
      onSaveActivity={saveProjectActivity}
      researchFor={item => ({
        signals:linked(item).flatMap(series=>series.signals??[]),
        shoppingStatus: linked(item).find(series => series.shoppingStatus)?.shoppingStatus,
        researching:linked(item).some(series=>pendingResearch.current.has(series.id)),
        blogDiscovery:linked(item).flatMap(series=>series.blogDiscovery??[]).slice(0,6),
        tripContext: (() => {
          const trip = linked(item).find(entry => entry.trip)?.trip;
          return trip ? [trip.season, trip.travelers.map(partyCountLabel).join(" / "), trip.hotel].filter(Boolean).join(" · ") : undefined;
        })(),
        message: researchStatus[item.id] ?? (() => {
          const series = linked(item);
          const outcome=series.map(entry=>entry.researchOutcome).find(Boolean);
          if(outcome)return outcome.message;
          if (!series.some(entry => entry.trip && usesFocusedTopics(entry.trip))) return undefined;
          const topics = series.flatMap(entry => entry.topics);
          const bookings = topics.filter(topic => topic.kind === "예약형" && topic.evidence?.length).length;
          const matched = topics.filter(topic => topic.search).length;
          return `검색 신호 연결 ${matched}편 · 출처 링크가 있는 예약형 ${bookings}편 · 근거가 부족한 후보는 추가 조사 대상입니다.`;
        })(),
        sources: [...new Map(linked(item).flatMap(series => series.sources ?? []).map(source => [source.url, source])).values()],

      })}

      onWrite={(item, id) => {
        for (const series of linked(item)) {
          const topic = series.topics.find(entry => series.id + "/" + entry.id === id);
          if (!topic) continue;
          setProject(item);
          setWorkspace(previous => ({ ...previous, activeId: series.id }));
          setTopicForm(topic);
          setSeriesForm(false);
          setView("series");
          setStudio(false);
          break;
        }
      }}
      onAddTopic={(item, stage, title, kind) => {
        if (!title || !kinds.includes(kind)) return "제목과 글 유형을 확인해 주세요.";
        return addTopicForDestination(item, { id: crypto.randomUUID(), title, kind, status: "예정", stage: travelStages[stage], note: "", edited: true });
      }}
      onDeleteTopics={deleteTopics}
      onManageSeries={() => {
        setProject(undefined);
        setTopicForm(undefined);
        setStudio(false);
      }}
    />
  </main>;
  return <main className="min-h-screen bg-[#f7f4f8] text-[#292330]">
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-7 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><button type="button" onClick={() => setStudio(true)} className="text-sm font-semibold text-[#685875] underline">스튜디오로 돌아가기</button><h1 className="mt-1 text-3xl font-bold tracking-tight">{project ? `${project.country} ${project.region} 글감 기획` : "여행 연재 관리"}</h1></div>
        {view === "series" && <button className={primary} disabled={!ready} aria-expanded={seriesForm} onClick={() => setSeriesForm(!seriesForm)}>새 시리즈</button>}
      </header>
      <nav aria-label="여행 관리 메뉴" className="flex gap-2 border-b border-[#ded6e3]">
        {([["series", "시리즈 관리"], ["templates", "여행 템플릿"]] as const).map(([id, label]) => <button key={id} aria-pressed={view === id}
          className={`border-b-2 px-3 py-3 text-sm font-semibold ${view === id ? "border-[#604773] text-[#604773]" : "border-transparent text-[#6e6175]"}`}
          onClick={() => setView(id)}>{label}</button>)}
      </nav>
      {notice && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{notice}</p>}
      {!ready ? <p role="status" className="text-sm">저장한 연재를 불러오고 있어요.</p> : view === "templates" ? <section aria-labelledby="template-title" className={panel + " space-y-3 p-4 sm:p-6"}>
        <h2 id="template-title" className="text-xl font-bold">여행 템플릿</h2>
        <TemplateSettings storageScope="independent-travel" initiallyOpen />
      </section> : <>
        <dl className={panel + " grid grid-cols-3 divide-x divide-[#e6dfe9] py-4 text-center"}>
          {([["시리즈", visibleSeries.length], ["작성 예정", count - completed], ["완료", completed]] as const).map(([label, value]) =>
            <div key={label}><dt className="text-xs text-[#6e6175]">{label}</dt><dd className="mt-1 text-xl font-bold">{value}</dd></div>)}
        </dl>
        {seriesForm && <form onSubmit={addSeries} className={panel + " space-y-3 p-4"}>
          <h2 className="font-bold">새 여행 시리즈</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">시리즈 이름<input name="title" required maxLength={100} className={field} placeholder="예: 다낭 가족여행" /></label>
            <label className="text-sm">여행지<input name="region" required maxLength={60} className={field} placeholder="예: 다낭" /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">여행 시기<input name="season" className={field} maxLength={60} placeholder="예: 1월 겨울방학, 3박 4일" /></label>
            <label className="text-sm">호텔 이름<input name="hotel" className={field} maxLength={100} placeholder="예: 알마 리조트" /></label>
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">여행 구성원</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {companions.map((member) => <label key={member} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#d8cedd] px-3 py-2 text-sm">
                <input type="radio" name="member" checked={travelers.includes(member)} className="accent-[#604773]"
                  onChange={() => setTravelers([member])} /><span>{partyName(member)}</span>
              </label>)}
            </div>
            {travelers[0] && <p className="mt-2 text-sm text-slate-600" role="status">{partyName(travelers[0])} 기준: {partyCountLabel(travelers[0])}</p>}
          </fieldset>
          <label className="block text-sm">상세 내용<textarea name="details" className={field} rows={4} maxLength={1500} placeholder="예: 4인·6인 객실, 소파베드, 키즈클럽, 부모님 이동 동선, 라운딩 계획" /></label>
          <MixFields mix={newMix} setMix={setNewMix} />
          <div className="flex gap-2"><button className={primary}>시리즈와 필수 글감 만들기</button><button type="button" className={secondary} onClick={() => setSeriesForm(false)}>취소</button></div>
        </form>}
        <div className="grid items-start gap-4 md:grid-cols-[minmax(12rem,0.75fr)_minmax(0,2fr)]">
          <section className={panel + " p-4"} aria-labelledby="all-series">
            <h2 id="all-series" className="mb-3 font-bold">전체 시리즈</h2>
            <ul className="space-y-2">
              {visibleSeries.map((item) => {
                const done = item.topics.filter((topic) => topic.status === "완료").length;
                return <li key={item.id}><button type="button" aria-pressed={item.id === active?.id} onClick={() => {
                  if (save({ ...workspace, activeId: item.id })) { setTopicForm(undefined); setRatioOpen(false); setFilter("전체"); }
                }} className={`w-full rounded-xl border p-3 text-left ${item.id === active?.id ? "border-[#a994b7] bg-[#f3edf7]" : "border-[#e6dfe9] hover:bg-[#faf7fb]"}`}>
                  <span className="block break-words text-sm font-bold">{item.title}</span>
                  <span className="mt-1 block text-xs text-[#6e6175]">{item.region} · {done}/{item.topics.length}편 완료</span>
                </button></li>;
              })}
            </ul>
          </section>
          {active && <section className={panel + " min-w-0 overflow-hidden"} aria-labelledby="series-topics">
            <header className="border-b border-[#e6dfe9] p-4 sm:p-5">
              <p className="text-xs text-[#6e6175]">{[active.region, active.trip?.season, active.trip?.hotel].filter(Boolean).join(" · ")}</p>
              <div className="mt-1 flex items-start justify-between gap-3">
                <div className="min-w-0"><h2 id="series-topics" className="break-words text-lg font-bold">{active.title}</h2><p className="mt-1 text-xs text-[#6e6175]">내가 쓸 글감 · {topics.length}편</p></div>
                <button className={primary + " shrink-0"} aria-expanded={Boolean(topicForm)} onClick={() => setTopicForm(topicForm ? undefined : "new")}>글감 추가</button>
              </div>
              {active.trip && <details className="mt-3 text-xs text-[#6e6175]">
                <summary className="cursor-pointer">시리즈 기획 정보</summary>
                {active.trip.travelers.length > 0 && <p className="mt-2">{active.trip.travelers.join(" · ")}</p>}
                {active.trip.details && <p className="mt-2 whitespace-pre-wrap break-words">{active.trip.details}</p>}
              </details>}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs" aria-label="글 유형 비율">
                {kinds.map((kind) => <span key={kind} className="text-[#604773]">{travelKindLabel(kind)} {plannedMix[kind]}편{topics.length ? " · " + Math.round(plannedMix[kind] * 100 / topics.length) + "%" : ""}</span>)}
                {active.trip && <button className="min-h-9 font-semibold text-[#604773] underline" aria-expanded={ratioOpen} onClick={() => { setRatio(plannedMix); setRatioOpen(!ratioOpen); }}>비율 조정</button>}
              </div>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="글감 상태">
                {(["전체", "예정", "완료"] as const).map((value) => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === value ? "bg-[#604773] text-white" : "bg-[#f3edf7] text-[#604773]"}`}>{value === "예정" ? "작성 예정" : value}</button>)}
              </div>
            </header>
            {ratioOpen && active.trip && <form onSubmit={applyRatio} className="space-y-3 border-b border-[#e6dfe9] bg-[#faf7fb] p-4">
              <MixFields mix={ratio} setMix={setRatio} />
              <p className="text-xs text-[#6e6175]">직접 추가·수정한 글과 완료한 글은 유지하고, 예정인 자동 글감만 조정해요.</p>
              <button className={primary}>비율 적용</button>
            </form>}
            {topicForm && <form key={edited?.id || "new"} onSubmit={saveTopic} className="space-y-3 border-b border-[#e6dfe9] bg-[#faf7fb] p-4">
              <h3 className="font-bold">{edited ? "글감 수정" : "내가 쓸 글감 추가"}</h3>
              <label className="block text-sm">글감 제목<input name="title" defaultValue={edited?.title} required maxLength={140} className={field} /></label>
              <label className="block text-sm">글 유형<select name="kind" defaultValue={edited?.kind || "예약형"} className={field}>{kinds.map((kind) => <option key={kind} value={kind}>{travelKindLabel(kind)}</option>)}</select></label>
              <label className="block text-sm">여행 준비 단계<select name="stage" defaultValue={edited ? travelStages[stageIndex(edited) ?? -1] ?? "" : ""} className={field}>
                <option value="">단계 선택</option>{travelStages.map(stage => <option key={stage}>{stage}</option>)}
              </select></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="priority" defaultChecked={edited?.priority} />우선 작성 목록에 넣기</label>
              <label className="block text-sm">기획 메모<textarea name="note" defaultValue={edited?.note} rows={2} maxLength={1000} className={field} /></label>
              {!!edited?.evidence?.length && <details className="text-sm text-[#604773]">
                <summary className="cursor-pointer">글 작성에 참고할 상품 자료</summary>
                <ul className="mt-2 space-y-1">
                  {edited.evidence.filter(source => validTravelUrl(source.url)).map(source =>
                    <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="underline">{source.title}</a></li>,
                  )}
                </ul>
              </details>}
              <div className="flex gap-2"><button className={primary}>저장</button><button type="button" className={secondary} onClick={() => setTopicForm(undefined)}>취소</button></div>
            </form>}
            {visible.length ? <ol className="divide-y divide-[#e6dfe9]">
              {visible.map((topic) => {
                const index = topics.indexOf(topic);
                return <li key={topic.id} className="grid grid-cols-[1.65rem_minmax(0,1fr)] gap-2 p-4 sm:p-5">
                  <span className="text-sm font-bold text-[#6e6175]">{index + 1}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#604773]">{topic.stage && topic.stage + " · "}{travelKindLabel(topic.kind)} · {topic.status === "예정" ? "작성 예정" : "완료"}</p>
                    <h3 className="mt-1 break-words text-sm font-bold leading-6">{topic.title}</h3>
                    {topic.note && <details className="mt-1 text-xs text-[#6e6175]"><summary className="cursor-pointer py-1">기획 메모</summary><p className="whitespace-pre-wrap break-words pt-1 leading-5">{topic.note}</p></details>}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {filter === "전체" && <>{[-1, 1].map((delta) => <button key={delta} className="min-h-9 rounded-lg border border-[#e6dfe9] px-2 text-sm disabled:opacity-35"
                        aria-label={topic.title + (delta < 0 ? " 위로 이동" : " 아래로 이동")} disabled={!topics[index + delta]} onClick={() => shift(topic.id, delta)}>{delta < 0 ? "↑" : "↓"}</button>)}</>}
                      <button className="min-h-9 rounded-lg px-2 text-xs text-[#604773]" onClick={() => setTopicForm(topic)}>수정</button>
                      <button className="min-h-9 rounded-lg px-2 text-xs font-semibold text-[#604773]" onClick={() => updateTopics(topics.map((item) => item.id === topic.id ? { ...item, status: item.status === "완료" ? "예정" : "완료" } : item))}>{topic.status === "완료" ? "예정으로" : "완료 표시"}</button>
                    </div>
                  </div>
                </li>;
              })}
            </ol> : <p className="p-5 text-sm text-[#6e6175]">{filter === "전체" ? "이번 여행에서 연재할 첫 글감을 추가해 보세요." : "이 상태의 글감이 없어요."}</p>}
          </section>}
        </div>
      </>}
    </div>
  </main>;
}
