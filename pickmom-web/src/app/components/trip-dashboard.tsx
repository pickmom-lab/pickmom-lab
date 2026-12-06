"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { nhaTrangExperience, travelStages } from "./nha-trang-plan";
import { deleteDestination, destinationId, listDestinations, nhaTrang, saveDestination, saveDestinations, saveTripPhotosForDestination, type TripDestination } from "./trip-photo-library";
import TripLibrary from "./trip-library";
import TravelDatalabTop500 from "./travel-datalab-top500";
import TravelTripdamoaReference from "./travel-tripdamoa-reference";
import { isRegisteredTravelCity } from "../travel-series/travel-trend-paste";
import { trendForDestination, type TravelTrendSeed } from "../travel-series/travel-trend-seed";
import { TemplateSettings } from "./travel-template";
import { companions, kinds, travelKindLabel, partyCountLabel, partyName, type Trip, type Companion, type Kind } from "../travel-series/travel-plan";
import { countryForWholeProject, countryOptions, knownCountriesForRegion, notesForTripStop, parseTripRoute, splitTripRegions, suggestedRegions } from "./trip-geography";
import type { SearchSignal, ShoppingStatus, TopicSource } from "../travel-series/travel-topic-evidence";
import type { BlogDiscovery, TopicReview } from "../travel-series/travel-discovery-quality";
import { TravelTopicBoard, TravelKeywordExplorer } from "./travel-topic-board";
import { searchSignalLabel, boardCounts, primaryRecommendations } from "../travel-series/travel-topic-board";

type DashboardTopic = { id: string; title: string; kind: Kind; status: string; stage?: number; queueBatch?: number; intent: string; reviewFocus?: string; keyword?: string; search?: SearchSignal; evidence?: TopicSource[]; review?: TopicReview };
type ProjectTopic = DashboardTopic & { owner: TripDestination };
type Props = {
  topicsFor: (destination: TripDestination) => DashboardTopic[];
  publishedFor: (destination: TripDestination) => number;
  onWrite: (destination: TripDestination, topicId: string) => void;
  onSetQueued: (topicIds: string[], queued: boolean) => boolean;
  onAddTopic: (destination: TripDestination, stage: number, title: string, kind: Kind) => string | undefined;
  onDeleteTopics: (ids: string[]) => boolean;
  onManageSeries: () => void;
  onCreatePlan: (destination: TripDestination, trip: Trip, linkedGroup?: boolean) => boolean;
  hasPlan: (destination: TripDestination) => boolean;
  onDeletePlan: (destination: TripDestination) => boolean;
  activityFor: (destination: TripDestination) => string;
  onSaveActivity: (destination: TripDestination, details: string) => boolean;
  researchFor: (destination: TripDestination) => { message?: string; sources: TopicSource[]; tripContext?: string; blogDiscovery?: BlogDiscovery[]; signals?:SearchSignal[]; shoppingStatus?: ShoppingStatus; researching?:boolean };
  onAddKeyword:(destination:TripDestination,signal:SearchSignal)=>string|undefined;
  onResearch:(destination:TripDestination)=>void;

};

const tabs = ["개요", "글감", "글감 상태", "작성 대기", "여행 기록", "사진 보관함", "작성 규칙", "성과"] as const;
type Section = typeof tabs[number];
const field = "min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
const secondary = "rounded-xl border border-blue-100 bg-white px-3 py-2 text-sm font-medium text-blue-900 hover:bg-blue-50";
const primary = "rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50";
const activeDestinationKey = "pickmom-trip-studio-active";
type CountryCandidate = { country: string; label: string };
const travelStyles: Record<string, { hero: string; chip: string; card: string; milestone: string; description?: string }> = {
  와이키키: {
    hero: "from-[#082748] via-[#075985] to-[#0788a0]",
    chip: "border-sky-200 bg-sky-50 text-sky-950 hover:bg-sky-100",
    card: "border-sky-200 bg-sky-50/70", milestone: "bg-sky-800",
    description: "오아후 해변 · 시내 교통 · 가족 체험",
  },
  힐로: {
    hero: "from-[#082f2a] via-[#11583e] to-[#34805a]",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-950 hover:bg-emerald-100",
    card: "border-emerald-200 bg-emerald-50/70", milestone: "bg-emerald-900",
    description: "빅아일랜드 동쪽 · 폭포 · 화산 국립공원",
  },
};
const defaultTravelStyle = {
  hero: "from-[#081e45] via-[#123e85] to-[#126fc4]",
  chip: "border-blue-100 bg-white text-blue-900 hover:bg-blue-50",
  card: "border-blue-100 bg-blue-50/40", milestone: "bg-blue-800",
};
const travelStyle = (region?: string) => region && travelStyles[region] ? travelStyles[region] : defaultTravelStyle;

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm md:p-6">
    <h3 className="mb-4 text-lg font-semibold tracking-tight text-slate-900">{title}</h3>
    {children}
  </section>;
}

function StageTopics({ topics, showRegion, onOpen }: {
  topics: ProjectTopic[];
  showRegion: boolean;
  onOpen: Props["onWrite"];
}) {
  if (!topics.length) return <p className="border-t border-slate-200 px-4 py-3 text-sm text-slate-600">아직 등록한 글감이 없어요.</p>;
  return <ul className="divide-y divide-slate-100 border-t border-slate-200">
    {topics.map(topic => <li key={topic.id} className="px-4 py-2.5">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {showRegion && <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${travelStyle(topic.owner.region).chip}`}>{topic.owner.region}</span>}
        <button type="button" className="text-left text-sm font-medium leading-6 text-slate-900 hover:underline focus-visible:underline" onClick={() => onOpen(topic.owner, topic.id)}>{topic.title}</button>
      </div>
      <p className="mt-1 text-xs text-slate-600">{topic.review?.seriesReviewed&&topic.review.demand==="observed"?"검색 근거·시리즈 검수 통과":topic.review?.seriesReviewed?"출처 기반 추가 조사 후보":topic.review?"이전 검수 · 시리즈 재검수 필요":"기존 글감 · 검색 적합성 별도 확인"}</p>
      {topic.search ? <p className="mt-1 text-xs leading-5 text-slate-600">{searchSignalLabel(topic.search)} · {topic.search.keyword}</p>
        : topic.keyword && topic.keyword !== topic.title ? <p className="mt-1 text-xs leading-5 text-slate-600">기획 키워드 · {topic.keyword}</p>
        : null}
    </li>)}
  </ul>;
}

const iconButton = "grid h-9 w-9 place-items-center rounded-lg border border-blue-100 bg-white text-blue-900 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-700";

function QueueIcon({ type }: { type: "edit" | "remove" }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {type === "edit" ? <path d="m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5z" /> :
      <path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7" />}
  </svg>;
}

type TopicGroup = { label: string; stage?: number; entries: ProjectTopic[] };

function groupTopics(topics: ProjectTopic[], stage?: number): TopicGroup[] {
  if (stage !== undefined) return [{ label: travelStages[stage], stage, entries: topics.filter(topic => topic.stage === stage) }];
  return [...travelStages.map((label, index) => ({ label, stage: index, entries: topics.filter(topic => topic.stage === index) })),
    { label: "단계 미지정", entries: topics.filter(topic => topic.stage === undefined) }];
}

function GroupedTopics({ groups, showHeadings, showEmptyStages = false, renderStageAction, renderStageForm, renderTopic }: {
  groups: TopicGroup[];
  showHeadings: boolean;
  showEmptyStages?: boolean;
  renderStageAction?: (stage: number) => ReactNode;
  renderStageForm?: (stage: number) => ReactNode;
  renderTopic: (topic: ProjectTopic) => ReactNode;
}) {
  const populated = groups.filter(group => group.entries.length || (showEmptyStages && group.stage !== undefined));
  if (!populated.length) return <p className="text-sm text-slate-600">아직 등록된 글감이 없어요.</p>;
  return <>{populated.map(group => <section key={group.label} aria-label={group.label} className="mt-4 rounded-xl border border-slate-200 px-3">
    {showHeadings && <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 py-3 text-sm">
      <h4 className="font-semibold">{group.label}</h4>
      {group.stage !== undefined && renderStageAction?.(group.stage)}
      <span className="ml-auto text-xs text-slate-600">{group.entries.length}편</span>
    </div>}
    {group.stage !== undefined && renderStageForm?.(group.stage)}
    {group.entries.length ? <ul className="divide-y">{group.entries.map(topic => <li key={topic.id} className="flex items-start gap-3 py-3">{renderTopic(topic)}</li>)}</ul> :
      <p className="py-3 text-sm text-slate-600">아직 등록된 글감이 없어요.</p>}
  </section>)}</>;
}

function InlineTopicForm({ stage, onSave, onCancel }: {
  stage: string;
  onSave: (title: string, kind: Kind) => string | undefined;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const failure = onSave(String(values.get("title") ?? "").trim(), String(values.get("kind")) as Kind);
    if (failure) setError(failure);
    else onCancel();
  }

  return <form onSubmit={submit} aria-label={stage + " 글감 추가"} className="space-y-2 border-b border-slate-200 py-3">
    <div className="flex flex-wrap gap-2">
      <input name="title" aria-label="글감 제목" placeholder="글감 제목" autoFocus required className={field + " w-full sm:flex-1"} />
      <select name="kind" aria-label="글 유형" defaultValue="정보형" className={field}>
        {kinds.map(kind => <option key={kind} value={kind}>{travelKindLabel(kind)}</option>)}
      </select>
      <button type="submit" className={primary}>추가</button>
      <button type="button" className={secondary} onClick={onCancel}>취소</button>
    </div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
  </form>;
}

function TopicDetails({ topic, regionLabel }: { topic: ProjectTopic; regionLabel?: string }) {
  return <div className="min-w-0 flex-1">
    <div className="flex flex-wrap items-center gap-2 text-xs text-blue-800">
      {Boolean(regionLabel) && <span className={`rounded-full border px-2 py-0.5 ${travelStyle(topic.owner.region).chip}`}>{regionLabel}</span>}
      <span>{travelKindLabel(topic.kind)}{topic.status === "아이디어" ? "" : " · " + topic.status}</span>
    </div>
    <p className="mt-1 text-sm font-medium">{topic.title}</p>
    <p className="mt-1 text-xs text-slate-600">{topic.review?.seriesReviewed&&topic.review.demand==="observed"?"검색 근거·시리즈 검수 통과":topic.review?.seriesReviewed?"출처 기반 추가 조사 후보":topic.review?"이전 검수 · 시리즈 재검수 필요":"기존 글감 · 검색 적합성 별도 확인"}{topic.review&&` · ${topic.review.reason}`}</p>
    {!!topic.review?.blogEvidence?.length&&<details className="mt-1 text-xs text-slate-600"><summary>참고 검색 결과</summary>{topic.review.blogEvidence.map(sample=><p key={sample.url}><a href={sample.url} target="_blank" rel="noreferrer" className="text-blue-800 underline">{sample.title}</a> · {sample.query} 정확도순 {sample.rank}위 표본</p>)}</details>}
    {topic.search ? <p className="mt-1 text-xs text-slate-600">
      {searchSignalLabel(topic.search)} · {topic.search.keyword}
      {topic.search.provider === "naver" && (topic.search.pc !== undefined || topic.search.mobile !== undefined) &&
        <span className="block">월간 검색 · PC {topic.search.pc ?? "미확인"} / 모바일 {topic.search.mobile ?? "미확인"}</span>}
    </p> : topic.keyword && topic.keyword !== topic.title ? <p className="mt-1 text-xs text-slate-600">기획 키워드 · {topic.keyword}</p> : null}
    {topic.reviewFocus && <p className="mt-1 text-xs leading-5 text-slate-600"><span className="font-medium text-slate-800">확인할 점</span> · {topic.reviewFocus}</p>}
  </div>;
}

export default function TripDashboard({ topicsFor, publishedFor, onWrite, onSetQueued, onAddTopic, onDeleteTopics, onManageSeries, onCreatePlan, hasPlan, onDeletePlan, activityFor, onSaveActivity, researchFor, onAddKeyword, onResearch }: Props) {
  const [destinations, setDestinations] = useState([nhaTrang]);
  const [selected, setSelected] = useState<TripDestination>();
  const [created, setCreated] = useState<TripDestination>();
  const [createdAreas, setCreatedAreas] = useState<TripDestination[]>([]);
  const [parentDraft, setParentDraft] = useState<TripDestination>();
  const createdAction = useRef<HTMLButtonElement>(null);
  const trendForm = useRef<HTMLDivElement>(null);
  const [destinationsLoaded,setDestinationsLoaded]=useState(false);
  const [section, setSection] = useState<Section>("개요");
  const [homeBoard,setHomeBoard]=useState(false);
  const [stage, setStage] = useState<number>();
  const [addStage, setAddStage] = useState<number>();
  const [filterProjectId, setFilterProjectId] = useState("");
  const [selectedTopicIds, setSelectedTopicIds] = useState(() => new Set<string>());
  const [queueMessage, setQueueMessage] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [trendSeed, setTrendSeed] = useState<TravelTrendSeed>();
  const [quickExperience,setQuickExperience]=useState(false);
  const [photoDrafts,setPhotoDrafts]=useState<{id:string;file:File}[]>([]);
  const [traveler, setTraveler] = useState<Companion>();
  const [countryCandidates, setCountryCandidates] = useState<CountryCandidate[]>([]);
  const [countryOpen, setCountryOpen] = useState(false);
  const [travelMonth, setTravelMonth] = useState("");
  const [hotel, setHotel] = useState("");
  const [areaHotels, setAreaHotels] = useState<Record<string, string>>({});
  const [details, setDetails] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef=useRef(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (created) createdAction.current?.focus();
  }, [created]);
  const [error, setError] = useState("");

  useEffect(()=>{if(adding&&trendSeed)trendForm.current?.scrollIntoView({block:"start",behavior:"smooth"});},[adding,trendSeed]);
  useEffect(() => {
    listDestinations().then(items => {
      setDestinations(items);setDestinationsLoaded(true);
      const activeId = sessionStorage.getItem(activeDestinationKey);
      setSelected(items.find(item => item.id === activeId));
    }).catch(() => setError("저장된 여행지를 불러올 수 없어요."));
  }, []);

  function open(item: TripDestination) {
    sessionStorage.setItem(activeDestinationKey, item.id);
    setSelected(item);
    setSection("개요");
    setStage(undefined);
    setAddStage(undefined);
    setFilterProjectId("");
    setSelectedTopicIds(new Set());
    setQueueMessage("");
  }

  function childrenOf(item: TripDestination) {
    return destinations.filter(destination => destination.parentId === item.id ||
      (item.scope === "country" && destination.country === item.country && !destination.scope && !destination.parentId));
  }

  function projectsUnder(item: TripDestination) {
    const projects = new Map([[item.id, item]]);
    for (const project of projects.values()) {
      for (const child of childrenOf(project)) projects.set(child.id, child);
    }
    return [...projects.values()];
  }

  const parsedRoute = parseTripRoute(region);
  const linkedRoute = parentDraft
    ? { parent: parentDraft.region, country: parentDraft.country, places: parsedRoute?.parent === parentDraft.region ? parsedRoute.places : splitTripRegions(region) }
    : parsedRoute;

  function selectTrendDestination(market: string, place: string, trend?: TravelTrendSeed) {
        if(savingRef.current||!destinationsLoaded)return false;
        if(adding&&(details.trim()||photoDrafts.length||hotel||traveler||travelMonth)&&!window.confirm("작성 중인 메모와 첨부 사진 선택을 취소하고 다른 여행지를 선택할까요?"))return false;
        const existing = destinations.find(item => isRegisteredTravelCity({country:market,region:place},[item]));
        if (existing) { open(existing); return true; }
        setCreated(undefined); setCreatedAreas([]); setParentDraft(undefined);
        setCountry(market); setCountryOpen(true); setCountryCandidates([{country:market,label:market}]);
        setTrendSeed(trend); setQuickExperience(false); setPhotoDrafts([]);
        setRegion(place); setHotel(""); setDetails(""); setAreaHotels({}); setTraveler(undefined); setTravelMonth("");
        setError(""); setAdding(true);
        return true;
  }

  function finishCreation(destination: TripDestination, areas: TripDestination[] = []) {
    setCreated(destination);
    setCreatedAreas(areas);
    setAdding(false);
    setRegion("");
    setTrendSeed(undefined);
    setQuickExperience(false);setPhotoDrafts([]);
    setCountry("");
    setCountryOpen(false);
    setCountryCandidates([]);
    setParentDraft(undefined);
    setTraveler(undefined);
    setTravelMonth("");
    setHotel("");
    setAreaHotels({});
    setDetails("");
  }

  async function add() {
    if (savingRef.current || !destinationsLoaded || !region.trim()) return;
    savingRef.current=true;
    setSaving(true);
    setError("");
    try {
      let resolvedCountry = linkedRoute?.country || country.trim();
      const lookup = linkedRoute?.parent ?? region.trim();
      const wholeCountry = countryForWholeProject(lookup);
      const scope = parentDraft?.scope ?? (parsedRoute?.itinerary && !parentDraft ? "country" : wholeCountry && (!resolvedCountry || wholeCountry === resolvedCountry) ? "country" : undefined);
      const regionName = scope && wholeCountry ? wholeCountry : lookup;
      if (scope && wholeCountry) resolvedCountry = wholeCountry;
      if (!resolvedCountry) {
        const known = knownCountriesForRegion(lookup);
        if (known.length === 1) {
          resolvedCountry = known[0];
        } else {
          const response = await fetch("/api/travel-geography?" + new URLSearchParams({ region: lookup }));
          const result = response.ok ? await response.json() as { candidates: CountryCandidate[]; exactCountry?: string } : undefined;
          if (result?.exactCountry) {
            resolvedCountry = result.exactCountry;
          } else {
            setCountryCandidates(result?.candidates ?? []);
            setCountryOpen(true);
            setError(result?.candidates.length ? "지역 이름이 비슷한 곳이 있어요. 여행할 국가를 골라 주세요." : "이 지역의 국가를 확인할 수 없어요. 국가를 선택해 주세요.");
            return;
          }
        }
      }
      if (linkedRoute?.places.some(place => {
        const known = knownCountriesForRegion(place);
        const namedCountry = countryForWholeProject(place);
        return (namedCountry && namedCountry !== resolvedCountry) || (known.length === 1 && known[0] !== resolvedCountry);
      })) {
        setError("서로 다른 국가의 지역이 포함돼 있어요. 여행지를 국가별로 추가해 주세요.");
        return;
      }
      const standaloneItinerary = !parentDraft ? parsedRoute?.itinerary : undefined;
      const groupName = standaloneItinerary ? resolvedCountry : regionName;
      const id = destinationId(resolvedCountry, groupName, scope);
      if (linkedRoute) {
        if(photoDrafts.length){setError("여러 지역을 함께 추가할 때는 각 지역의 사진 보관함에서 사진을 등록해 주세요.");return;}
        const currentParent = parentDraft ?? destinations.find(item => item.id === id) ?? { id, country: resolvedCountry, region: groupName, scope };
        const parent = standaloneItinerary ? { ...currentParent, itinerary: standaloneItinerary } : currentParent;
        const ancestorIds = new Set([parent.id]);
        let ancestorId = parent.parentId;
        while (ancestorId && !ancestorIds.has(ancestorId)) {
          ancestorIds.add(ancestorId);
          ancestorId = destinations.find(item => item.id === ancestorId)?.parentId;
        }
        const areasById = new Map<string, TripDestination>();
        for (const place of linkedRoute.places) {
          const areaId = destinationId(resolvedCountry, place);
          if (areaId === parent.id) continue;
          if (ancestorIds.has(areaId)) {
            setError(`${place}은 상위 여행지라 이곳의 하위 지역으로 추가할 수 없어요.`);
            return;
          }
          const saved = destinations.find(item => item.id === areaId);
          if (saved?.parentId && saved.parentId !== parent.id) {
            setError(`${place}은 이미 다른 상위 여행지에 연결되어 있어요. 해당 프로젝트를 열어 주세요.`);
            return;
          }
          areasById.set(areaId, { id: areaId, country: resolvedCountry, region: place, parentId: parent.id });
        }
        const areas = [...areasById.values()];
        if (!areas.length) {
          setError("상위 여행지와 다른 하위 지역 이름을 입력해 주세요.");
          return;
        }
        await saveDestinations([parent, ...areas]);
        setDestinations(await listDestinations());
        for (const area of areas) {
          if (topicsFor(area).length) continue;
          const areaHotel = areas.length > 1 ? areaHotels[area.region] ?? "" : hotel;
          const areaNotes = notesForTripStop(details, area.region, areas.map(item => item.region));
          if (!onCreatePlan(area, { region: area.region, travelers: traveler ? [traveler] : [], hotel: areaHotel.trim(), details: areaNotes, season: travelMonth, trend: trendForDestination(trendSeed, area.country, area.region) })) {
            setError("하위 여행지는 저장했지만 일부 글감을 저장하지 못했어요. 다시 시도해 주세요.");
            return;
          }
        }
        if ((parent.itinerary?.length || !topicsFor(parent).length) && !onCreatePlan(parent, { region: parent.region, travelers: traveler ? [traveler] : [], hotel: "", details: parent.scope === "country" ? "" : details.trim(), season: travelMonth, itinerary: parent.itinerary, trend: trendForDestination(trendSeed, parent.country, parent.region) }, true)) {
          setError("하위 지역 글감은 저장했지만 상위 여행지의 전체 글감을 저장하지 못했어요.");
          return;
        }
        finishCreation(areas.length === 1 ? areas[0] : parent, areas.length > 1 ? areas : []);
        return;
      }
      const latest=await listDestinations();
      setDestinations(latest);
      let destination = latest.find(item => item.id === id || (trendSeed && isRegisteredTravelCity({country:resolvedCountry,region:regionName},[item])));
      if(trendSeed&&destination&&hasPlan(destination)){
        setError("이미 등록된 여행지입니다. 기존 프로젝트에서 경험과 사진을 추가해 주세요.");
        return;
      }
      const existedBeforeSave=Boolean(destination);
      if (!destination) {
        if(photoDrafts.length)await saveTripPhotosForDestination({id,country:resolvedCountry,region:regionName,scope},photoDrafts);
        else await saveDestination(resolvedCountry, regionName, scope);
        const updated = await listDestinations();
        setDestinations(updated);
        destination = updated.find(item => item.id === id);
      }
      if (!destination) throw new Error("Destination missing");
      if(existedBeforeSave&&photoDrafts.length)await saveTripPhotosForDestination(destination,photoDrafts);

      if (!onCreatePlan(destination, { region: destination.region, travelers: traveler ? [traveler] : [], hotel: hotel.trim(), details: details.trim(), season: travelMonth, trend: trendForDestination(trendSeed, destination.country, destination.region) })) {
        setError("여행지는 저장했지만 글감은 저장하지 못했어요. 다시 시도해 주세요.");
        return;
      }
      finishCreation(destination);
    } catch {
      setError("여행지를 저장할 수 없어요. 브라우저 저장 설정을 확인해 주세요.");
    } finally {
      savingRef.current=false;
      setSaving(false);
    }
  }

  async function remove(item: TripDestination) {
    const name = item.scope === "country" ? item.country + " 전체" : item.region;
    const detail = destinations.some(destination => destination.parentId === item.id) || item.scope === "country" ? " 하위 여행지는 유지됩니다." : "";
    if (!window.confirm(`${name} 여행지를 삭제할까요? 이 프로젝트의 글감, 사진, 기록과 성과가 삭제됩니다.${detail}`)) return;
    setDeleting(true);
    setError("");
    try {
      await deleteDestination(item.id);
      setDestinations(previous => previous.filter(destination => destination.id !== item.id));
      setCreated(previous => previous?.id === item.id ? undefined : previous);
      setSelected(undefined);
      sessionStorage.removeItem(activeDestinationKey);
      if (!onDeletePlan(item)) setError("여행지와 사진을 삭제했어요. 브라우저에 저장된 일부 글감과 기록을 지우지 못했어요.");
    } catch {
      setError("여행지를 삭제할 수 없어요. 다시 시도해 주세요.");
    } finally {
      setDeleting(false);
    }
  }

  const projects = selected ? projectsUnder(selected) : [];
  const visibleProjects = filterProjectId ? projects.filter(item => item.id === filterProjectId) : projects;
  const allTopics = projects.flatMap(owner => topicsFor(owner).map(topic => ({ ...topic, owner })));
  const topics = filterProjectId ? allTopics.filter(topic => topic.owner.id === filterProjectId) : allTopics;
  const topicGroups = groupTopics(topics, stage);
  const recommendations=primaryRecommendations(topics);
  const published = projects.reduce((total, item) => total + publishedFor(item), 0);
  const planned = allTopics.filter(topic => topic.status === "작성 예정" || topic.status === "작성 시작");

  function toggleTopicSelection(id: string, checked: boolean) {
    setQueueMessage("");
    setSelectedTopicIds(previous => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function deleteSelectedTopics(ids: string[]) {
    if (!ids.length || !window.confirm(`이 단계에서 선택한 글감 ${ids.length}편을 삭제할까요?`)) return;
    if (!onDeleteTopics(ids)) {
      setError("선택한 글감을 삭제하지 못했어요. 다시 시도해 주세요.");
      return;
    }
    const removed = new Set(ids);
    setError("");
    setSelectedTopicIds(previous => new Set([...previous].filter(id => !removed.has(id))));
    setQueueMessage(`글감 ${ids.length}편을 삭제했어요.`);
  }

  function saveQueue(ids: string[], queued: boolean) {
    if (!onSetQueued(ids, queued)) {
      setError("작성 대기 목록을 저장할 수 없어요. 다시 시도해 주세요.");
      return;
    }
    setError("");
    setSelectedTopicIds(new Set());
    setQueueMessage(queued ? `${ids.length}편을 작성 대기에 넣었어요.` : "작성 대기에서 뺐어요.");
  }
  const isNhaTrang = selected?.id === nhaTrang.id;
  const research = selected ? researchFor(visibleProjects.length === 1 ? visibleProjects[0] : selected) : undefined;
  const createdName = created?.scope === "country" ? `${created.country} 전체` : [created?.country, created?.region].filter(Boolean).join(" ");
  const countryProject = selected?.scope === "country";
  const localProjects = selected ? childrenOf(selected) : [];

  const parentProject = selected && !countryProject
    ? destinations.find(item => item.id === selected.parentId) ?? destinations.find(item => item.country === selected.country && item.scope === "country")
    : undefined;
  const activeStyle = selected ? travelStyles[selected.region] : undefined;
  const latestBatch = allTopics.reduce((latest, topic) => Math.max(latest, topic.queueBatch ?? 0), 0);
  const overviewTopics = latestBatch ? planned.filter(topic => topic.queueBatch === latestBatch) : allTopics;
  const unclassified = overviewTopics.filter(topic => topic.stage === undefined);

  return <section className="mx-auto max-w-6xl space-y-5 pb-8" aria-label="PICKMOM TRIP STUDIO">
    <header className={`overflow-hidden rounded-[2rem] bg-gradient-to-br px-6 py-9 text-white shadow-lg shadow-blue-950/10 md:px-10 md:py-12 ${(activeStyle ?? defaultTravelStyle).hero}`}>
      <p className="text-sm font-semibold tracking-[0.16em] text-sky-200">PICKMOM TRIP STUDIO</p>
      {selected && <button className="mt-5 block text-sm text-sky-100 underline underline-offset-4" onClick={() => {
        sessionStorage.removeItem(activeDestinationKey);
        setSelected(undefined);
      }}>모든 여행지</button>}
      {parentProject && <button className="mt-2 block text-sm text-sky-100 underline underline-offset-4" onClick={() => open(parentProject)}>{parentProject.scope === "country" ? parentProject.country + " 전체" : parentProject.region} 프로젝트</button>}
      <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">{selected ? (countryProject ? `${selected.country} 전체` : `${selected.country} ${selected.region}`) : "여행 콘텐츠 현황"}</h2>
      <p className="mt-4 max-w-lg text-sm leading-6 text-white/90">{selected ? activeStyle?.description ?? (isNhaTrang ? "알마 리조트 · 골프 · 가족여행" : "여행 기록과 글감을 한곳에서 관리하세요.") : "여행지별로 글감을 모으고, 사진과 기록을 연결하세요."}</p>
    </header>
    {error && <p className="rounded-lg border border-rose-200 bg-white p-3 text-sm text-rose-800" role="status">{error}</p>}
    {!selected ? <>
      <TravelTripdamoaReference registered={destinations} onSelect={selectTrendDestination} busy={saving||!destinationsLoaded} />
      <details className="rounded-xl border border-blue-100 bg-white p-3"><summary className="cursor-pointer text-sm font-medium">네이버 데이터랩 TOP 500 (추가 조사)</summary><div className="mt-2"><TravelDatalabTop500 registered={destinations} onSelect={selectTrendDestination} /></div></details>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">관리 중인 여행시리즈</h3>
        <div className="flex gap-2"><button className={secondary} onClick={onManageSeries}>저장된 연재 관리</button>
          <button className={primary} disabled={saving||!destinationsLoaded} onClick={() => {
            if(adding&&(details.trim()||photoDrafts.length||hotel||traveler||travelMonth)&&!window.confirm("작성 중인 내용과 사진 선택을 취소할까요?"))return;
            setCreated(undefined);
            setCreatedAreas([]);
            setParentDraft(undefined);
            setTrendSeed(undefined);setQuickExperience(false);setPhotoDrafts([]);
            setRegion("");setCountry("");setDetails("");setHotel("");setTraveler(undefined);setTravelMonth("");setAreaHotels({});setCountryCandidates([]);setCountryOpen(false);
            setAdding(value => !value);
          }}>{adding ? "닫기" : "여행지 추가"}</button></div>
      </div>
      {created && <section aria-label="여행지 생성 완료" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-sky-50 p-5">
        <div role="status">
          <p className="font-semibold text-blue-950">{createdAreas.length ? `${created.region} 여행에 ${createdAreas.map(area => area.region).join(", ")} 일정을 저장했어요` : `${createdName} 여행지를 만들었어요`}</p>
          {createdAreas.length ? <p className="mt-1 text-sm text-slate-700">{createdAreas.map(area => `${area.region} 글감 ${topicsFor(area).length}편`).join(" · ")}</p> : <>
            <p className="mt-1 text-sm text-slate-700">글감 후보 {topicsFor(created).length}편이 준비됐어요.</p>
            {researchFor(created).message && <p className="mt-1 text-xs text-slate-600">{researchFor(created).message}</p>}
          </>}
        </div>
        <button ref={createdAction} type="button" className={primary} onClick={() => {
          open(created);
          setSection(createdAreas.length ? "개요" : "글감");
          setCreated(undefined);
          setCreatedAreas([]);
        }}>{createdAreas.length ? created.region + " 프로젝트 보기" : "글감 보기"}</button>
      </section>}
      {adding && <div ref={trendForm} className="scroll-mt-4"><Panel title={parentDraft ? parentDraft.region + " 하위 여행지 추가" : trendSeed ? trendSeed.region + " 여행지 추가" : "새 여행지"}>
        <form className="space-y-4" onSubmit={event => event.preventDefault()}>
          {trendSeed&&<div className="rounded-xl border border-blue-100 p-3 space-y-2"><p className="font-semibold">{trendSeed.country} · {trendSeed.region}</p><p className="text-xs text-slate-600">그냥 검색 수요로 기획하거나, 직접 경험과 사진을 추가한 다음 시작하세요.</p><div className="flex flex-wrap gap-2"><button type="button" disabled={saving||!destinationsLoaded||quickExperience} className={primary} onClick={()=>void add()}>{saving?"등록 중…":"검색 기반 글감 만들기"}</button><button type="button" disabled={saving} className={secondary} onClick={()=>{if(!quickExperience){setQuickExperience(true);return;}if((details.trim()||photoDrafts.length||hotel||traveler||travelMonth)&&!window.confirm("추가 입력을 지우고 검색 기반 기획으로 돌아갈까요?"))return;setDetails("");setPhotoDrafts([]);setHotel("");setTraveler(undefined);setTravelMonth("");setAreaHotels({});setQuickExperience(false);}}>{quickExperience?"검색 기반으로 돌아가기":"경험·사진·추가 요청"}</button><button type="button" disabled={saving} className={secondary} onClick={()=>{if((details.trim()||photoDrafts.length)&&!window.confirm("입력한 메모와 사진 선택을 취소할까요?"))return;setAdding(false);setTrendSeed(undefined);setQuickExperience(false);setPhotoDrafts([]);setDetails("");}}>취소</button></div></div>}
          {(!trendSeed||quickExperience)&&<>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">{parentDraft ? "하위 지역" : "국가 또는 지역"}<input className={field} required disabled={saving} list="studio-regions" value={region} maxLength={140} onChange={event => {
              if(photoDrafts.length&&!window.confirm("여행지를 바꾸면 선택한 사진이 해제됩니다. 계속할까요?"))return;
              setRegion(event.target.value);
              setTrendSeed(undefined);setPhotoDrafts([]);
              setCountryCandidates([]);
              setError("");
            }} placeholder={parentDraft ? "예: 와이키키, 힐로" : "예: 하와이, 와이키키, 힐로"} /></label>
            <datalist id="studio-regions">{suggestedRegions(country).map(name => <option key={name} value={name} />)}</datalist>
            {parentDraft ? <p className="self-end pb-2 text-sm text-slate-600">{parentDraft.country} · 상위 여행지 {parentDraft.region}</p> : countryOpen ? <label className="grid gap-1 text-sm">국가
              <select className={field} value={country} disabled={saving} onChange={event => { if(photoDrafts.length&&!window.confirm("국가를 바꾸면 선택한 사진이 해제됩니다. 계속할까요?"))return;setCountry(event.target.value); setTrendSeed(undefined);setPhotoDrafts([]); }}>
                <option value="">자동으로 찾기</option>
                {countryCandidates.length > 0 && <optgroup label="지역 검색 결과">{countryCandidates.map(item => <option key={item.country} value={item.country}>{item.label}</option>)}</optgroup>}
                <optgroup label="전체 국가 및 지역">{Array.from(new Set([...countryOptions, ...destinations.map(item => item.country)])).filter(name => !countryCandidates.some(item => item.country === name)).map(name => <option key={name} value={name}>{name}</option>)}</optgroup>
              </select>
            </label> : <div className="self-end text-sm text-slate-600"><button type="button" className="text-blue-800 underline" onClick={() => setCountryOpen(true)}>국가 직접 선택</button></div>}
          </div>
          {trendSeed && <p className="rounded-lg bg-sky-50 p-2 text-xs text-slate-700">선택한 트렌드 근거: {trendSeed.asOf} {trendSeed.dateBasis==="import"?"(붙여넣은 날짜, 원본 집계일 미확인)":""} · {trendSeed.country} {trendSeed.region} · {trendSeed.keywords.join(", ") || "지역 검색 신호"} (여행 경험이 아닌 조사 참고값)</p>}
          <p className="text-xs text-slate-600">{parentDraft ? "여러 지역은 쉼표로 나눠 적을 수 있어요." : "나라만 적으면 국가 전체를 열어요. 여러 지역을 쉼표로 나눠 쓰면 입력 순서대로 여행 코스를 만들어요."}</p>
          {linkedRoute && linkedRoute.places.length > 0 && <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-blue-950" role="status">
            {!parentDraft && parsedRoute?.itinerary ? `${parsedRoute.country ? parsedRoute.country + " 여행 · " : "방문 순서 · "}${parsedRoute.itinerary.join(" → ")}` : `${linkedRoute.parent} 아래에 ${linkedRoute.places.join(", ")}를 연결해요.`}
          </p>}
          <label className="grid gap-1 text-sm">
            여행 예정 월 (선택)
            <select className={field} value={travelMonth} onChange={event => setTravelMonth(event.target.value)}>
              <option value="">미정</option>
              {Array.from({ length: 12 }, (_, index) => (index + 1) + "월").map(month => <option key={month}>{month}</option>)}
            </select>
          </label>
          <fieldset><legend className="mb-2 text-sm font-medium">주요 독자 (선택)</legend>
            <div className="flex flex-wrap gap-2"><label className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/60 px-3 py-2 text-sm"><input type="radio" name="traveler" className="accent-blue-700" checked={!traveler} onChange={() => setTraveler(undefined)} />검색 수요 기반 자동 기획</label>{companions.map(item => <label key={item} className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/60 px-3 py-2 text-sm">
              <input type="radio" name="traveler" className="accent-blue-700" checked={traveler === item} onChange={() => setTraveler(item)} />
              <span>{partyName(item)}</span>
            </label>)}</div>
            {traveler && <p className="mt-2 text-sm text-slate-600" role="status">{partyName(traveler)} 기준: {partyCountLabel(traveler)}</p>}
          </fieldset>
          {linkedRoute && linkedRoute.places.length > 1 ? <div className="grid gap-3 sm:grid-cols-2">
            {linkedRoute.places.map(place => <label key={place} className="grid gap-1 text-sm">{place} 숙소 (선택)
              <input className={field} value={areaHotels[place] ?? ""} maxLength={120} onChange={event => setAreaHotels(previous => ({ ...previous, [place]: event.target.value }))} />
            </label>)}
          </div> : <label className="grid gap-1 text-sm">숙소 이름 (선택)<input className={field} value={hotel} maxLength={120} onChange={event => setHotel(event.target.value)} placeholder="예: 알마 리조트" /></label>}
          <label className="grid gap-1 text-sm">특별히 추가할 내용 또는 직접 경험 (선택)<textarea className={field} rows={5} value={details} maxLength={1400} onChange={event => setDetails(event.target.value)} placeholder="비워두면 최신 검색 수요로 자동 기획해요. 특별히 조사할 내용이나 실제로 경험한 내용만 추가해 주세요." /></label>
          {!linkedRoute&&<div className="space-y-2 rounded-xl border border-slate-200 p-3"><label className="grid gap-1 text-sm">직접 촬영한 여행 사진 (선택)<input type="file" multiple accept="image/*" disabled={saving} className="max-w-full text-xs" onChange={event=>{const files=Array.from(event.target.files??[]).filter(file=>file.type.startsWith("image/")&&file.type!=="image/svg+xml");const next=[...photoDrafts,...files.map(file=>({id:crypto.randomUUID(),file}))];if(next.length>15||next.some(item=>item.file.size>15*1024*1024)||next.reduce((sum,item)=>sum+item.file.size,0)>80*1024*1024){setError("사진은 최대 15장, 장당 15MB, 합계 80MB까지 선택할 수 있어요.");}else{setPhotoDrafts(next);setError("");}event.target.value="";}}/></label><p className="text-xs text-slate-600">최대 15장 · 원본은 해당 여행지 사진 보관함에만 저장합니다. 사진 속 장소나 경험은 메모로 알려 주세요.</p>{photoDrafts.map(photo=><div key={photo.id} className="flex items-center justify-between gap-2 text-xs"><span className="break-all">{photo.file.name}</span><button type="button" disabled={saving} className="underline" onClick={()=>setPhotoDrafts(old=>old.filter(item=>item.id!==photo.id))}>삭제</button></div>)}</div>}
          <div className="rounded-xl bg-sky-50 p-3 text-sm text-slate-700">
            <p>가본 장소나 계획 중인 코스, 실제로 고민한 예약 조건을 적어주면 관련 글감부터 만들어요.</p>
            <p className="mt-1 text-xs">글감 만들기를 선택하면 입력한 조건으로 웹 출처도 조사해요.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={saving || !destinationsLoaded || !region.trim()} onClick={() => void add()}>{saving ? "여행지 확인 중…" : "여행지 추가하고 글감 만들기"}</button>
          </div>
          </>}
        </form>
      </Panel></div>}
      <Panel title="전체 여행지 글감 상태"><div className="flex flex-wrap gap-3 text-sm text-slate-700">{Object.entries(boardCounts(destinations.flatMap(owner=>topicsFor(owner).map(topic=>({...topic,owner}))))).map(([label,count])=><span key={label}>{label} <strong>{count}</strong>편</span>)}</div><button type="button" className={secondary+" mt-3"} onClick={()=>setHomeBoard(v=>!v)}>{homeBoard?"전체 상태 접기":"전체 글감 상태 보기"}</button>{homeBoard&&<div className="mt-3"><TravelTopicBoard topics={destinations.flatMap(owner=>topicsFor(owner).map(topic=>({...topic,owner})))} showRegions onOpen={t=>onWrite(t.owner,t.id)} onQueue={onSetQueued}/></div>}</Panel>
      {Array.from(new Set(destinations.map(item => item.country))).map(name => <section key={name} aria-label={name}>
        <h4 className="mb-2 text-sm font-semibold text-[#665174]">{name}</h4>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.filter(item => item.country === name && !destinations.some(parent => parent.id === item.parentId)).sort((left, right) => Number(right.scope === "country") - Number(left.scope === "country")).map(item => {
            const projects = projectsUnder(item);
            const total = projects.reduce((count, project) => count + topicsFor(project).length, 0);
            const done = projects.reduce((count, project) => count + publishedFor(project), 0);
            const children = projects.filter(project => project.id !== item.id);
            const name = item.scope === "country" ? item.country + " 전체" : item.region;
            return <article key={item.id} aria-label={name} className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
              <button type="button" onClick={() => open(item)} className="block w-full p-5 text-left transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700">
                <span className="flex items-center justify-between gap-2 text-xl font-semibold">
                  {name}<span aria-hidden="true" className="text-base text-blue-800">→</span>
                </span>
                {item.id === nhaTrang.id && <span className="mt-1 block text-xs text-[#665174]">알마 리조트 · 골프 · 가족여행</span>}
                <span className="mt-2 block text-sm text-[#665174]">{done} / {total}편 발행</span>
              </button>
              {children.length > 0 && <ul aria-label={name + " 하위 여행지"} className="space-y-2 border-t border-blue-100 p-3">
                {children.map(child => <li key={child.id}>
                  <button type="button" onClick={() => open(child)} className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-medium ${travelStyle(child.region).chip}`}>
                    <span>{child.region}</span>
                    <span className="whitespace-nowrap text-xs">글감 {topicsFor(child).length}편 <span aria-hidden="true">→</span></span>
                  </button>
                </li>)}
              </ul>}
            </article>;
          })}
        </div>
      </section>)}
    </> : <>
      <nav aria-label="여행 프로젝트 메뉴" className="flex flex-wrap gap-2">
        {tabs.map(tab => <button key={tab} onClick={() => { setSection(tab); setStage(undefined); setAddStage(undefined); setFilterProjectId(""); }} aria-pressed={section === tab} className={section === tab ? primary : secondary}>{tab}</button>)}
        <button type="button" disabled={deleting} onClick={() => void remove(selected)} className="ml-auto rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50">{deleting ? "삭제 중…" : "여행지 삭제"}</button>
      </nav>
      {section === "개요" && <>
        <Panel title={selected.itinerary?.length ? "여행 일정의 지역" : "하위 여행지"}>
          {!!selected.itinerary?.length && <p className="mb-3 text-sm text-slate-700">{selected.itinerary.join(" → ")}</p>}
          <div className="flex flex-wrap gap-2">
            {localProjects.map(item => <button key={item.id} className={`rounded-xl border px-3 py-2 text-sm font-medium ${travelStyle(item.region).chip}`} onClick={() => open(item)}>{item.region} · 글감 {topicsFor(item).length}편</button>)}
            <button className={primary} onClick={() => {
              sessionStorage.removeItem(activeDestinationKey);
              setSelected(undefined);
              setCreated(undefined);
              setCreatedAreas([]);
              setTrendSeed(undefined);
              setParentDraft(selected);
              setCountry(selected.country);
              setCountryOpen(false);
              setCountryCandidates([]);
              setError("");
              setRegion("");
              setAdding(true);
            }}>{countryProject ? "이 국가에 지역 추가" : "하위 지역 추가"}</button>
          </div>
        </Panel>
        <button type="button" className={primary} onClick={()=>setSection("글감 상태")}>글감 상태 한눈에 보기</button>
        <dl className="grid grid-cols-2 gap-3">
        {[["작성 대기", planned.length], ["발행 완료", published]].map(([label, count]) => <div key={label} className="rounded-2xl border border-[#E9E2EC] bg-white p-4 md:p-6">
            <dt className="text-xs text-[#665174] md:text-sm">{label}</dt><dd className="mt-1 text-2xl font-semibold">{count}편</dd>
          </div>)}
        </dl>
        {projects.length > 1 && <Panel title={`${selected.region} 지역별 작성 대기`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map(item => {
              const count = planned.filter(topic => topic.owner.id === item.id).length;
              return <div key={item.id} className={`rounded-xl border p-3 ${travelStyle(item.region).card}`}>
                <p className="text-sm font-semibold">{item.id === selected.id ? `${item.region} 공통` : item.region}</p>
                {travelStyles[item.region]?.description && <p className="mt-1 text-xs text-slate-600">{travelStyles[item.region].description}</p>}
                <p className="mt-2 text-xs text-slate-600">작성 대기 {count}편</p>
              </div>;
            })}
          </div>
          <button type="button" className={secondary + " mt-3"} onClick={() => { setFilterProjectId(""); setSection("글감"); }}>통합 글감 전체 보기</button>
        </Panel>}
        <Panel title="여행 준비 7단계">
          {latestBatch > 0 && overviewTopics.length === 0 &&
            <p className="mb-3 text-sm text-slate-600">마지막으로 저장한 글감 중 작성 대기 중인 글감이 없어요.</p>}
          <ol aria-label="여행 준비 순서" className="ml-4 border-l-2 border-slate-200">
            {travelStages.map((label, index) => {
              const entries = overviewTopics.filter(topic => topic.stage === index);
              return <li key={label} className="relative pb-3 pl-6 last:pb-0">
                <span aria-hidden="true" className={`absolute -left-[17px] top-2 grid h-8 w-8 place-items-center rounded-full text-sm font-semibold text-white ring-4 ring-white ${travelStyle(selected.region).milestone}`}>{index + 1}</span>
                <details open={entries.length > 0} className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm focus-visible:outline-2 focus-visible:outline-blue-700 [&::-webkit-details-marker]:hidden">
                    <span className="font-semibold">{label}</span>
                    <span className="ml-auto text-slate-600">{entries.length}편</span>
                    <span className="text-xs text-slate-600 group-open:hidden">펼치기</span>
                    <span className="hidden text-xs text-slate-600 group-open:inline">접기</span>
                  </summary>
                  <StageTopics topics={entries} showRegion={projects.length > 1} onOpen={onWrite} />
                </details>
              </li>;
            })}
          </ol>
          {unclassified.length > 0 && <details className="ml-4 mt-4 rounded-xl border border-slate-200">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">단계 미지정 · {unclassified.length}편</summary>
            <StageTopics topics={unclassified} showRegion={projects.length > 1} onOpen={onWrite} />
          </details>}
        </Panel>
        {projects.length === 1 && <button type="button" className={secondary} onClick={() => { setStage(undefined); setSection("글감"); }}>전체 글감 보기</button>}
      </>}
      {section === "글감" && <Panel title="추천 글감">
        {projects.length > 1 && <div className="mb-4 flex flex-wrap gap-2" aria-label="글감 지역 선택">
          <button className={!filterProjectId ? primary : secondary} onClick={() => { setFilterProjectId(""); setAddStage(undefined); }}>모든 지역</button>
          {projects.map(item => <button key={item.id} className={filterProjectId === item.id ? primary : secondary} onClick={() => { setFilterProjectId(item.id); setAddStage(undefined); }}>
            {item.id === selected.id ? `${item.region} 공통` : item.region}
          </button>)}
        </div>}
        <div className="mb-4 space-y-3"><p className="text-sm text-slate-600">검색 근거와 편집 검수를 통과한 글감 중 먼저 쓸 만한 주제만 추천해요. 근거가 부족하면 억지로 채우지 않습니다.</p>{visibleProjects.length===1&&<button type="button" className={secondary} disabled={!hasPlan(visibleProjects[0])||research?.researching} onClick={()=>onResearch(visibleProjects[0])}>{research?.researching?"조사 중…":"추천 글감 다시 조사"}</button>}{recommendations.length?<ol aria-label="핵심 추천 글감" className="divide-y rounded-xl border border-slate-200">{recommendations.map((topic,index)=><li key={topic.id} className="flex items-start gap-3 p-3"><span className="text-sm font-semibold text-blue-800">{index+1}</span><TopicDetails topic={topic} regionLabel={projects.length>1?topic.owner.region:undefined}/><button type="button" className={secondary+" shrink-0"} onClick={()=>saveQueue([topic.id],true)}>작성 대기 추가</button></li>)}</ol>:<p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">아직 검색 근거가 확인된 추천 글감이 없어요. 조사를 실행하거나 기존 글감을 아래에서 확인할 수 있어요.</p>}{queueMessage&&<p role="status" className="text-sm text-blue-900">{queueMessage}</p>}</div>
        {visibleProjects.length===1?<details className="mb-4 rounded-xl border p-3"><summary className="cursor-pointer text-sm font-medium">연관 키워드 보기 ({research?.signals?.length??0}개)</summary><div className="mt-3"><TravelKeywordExplorer key={visibleProjects[0].id} signals={research?.signals??[]} shoppingStatus={research?.shoppingStatus} topics={topics} canRefresh={hasPlan(visibleProjects[0])} researching={research?.researching} onRefresh={()=>onResearch(visibleProjects[0])} onAdd={signal=>onAddKeyword(visibleProjects[0],signal)}/></div></details>:<p className="mb-3 text-xs text-slate-600">지역을 선택하면 해당 여행지의 연관 키워드와 재조사를 이용할 수 있어요.</p>}
        {research?.tripContext && <p className="mb-2 text-sm font-medium text-slate-700">입력한 여행 조건 · {research.tripContext}</p>}
        {research?.message && <p className="mb-3 rounded-xl bg-sky-50 p-3 text-sm text-blue-950" role="status">{research.message}</p>}
        {!!research?.blogDiscovery?.length && <details className="mb-3 rounded-xl border p-3 text-sm"><summary className="cursor-pointer font-medium">실제 네이버 블로그 · 지정 BP 검색 표본 (정확도순, 조회·판매 순위 아님)</summary>{research.blogDiscovery.map(item=><div key={item.query} className="mt-3"><p className="font-medium">{item.benchmarkAuthor?`지정 BP ${item.benchmarkAuthor} · `:"일반 검색 · "}{item.query} · {item.checkedAt?new Date(item.checkedAt).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"}):"조회일 미확인"} · {item.status==="ok"?`${item.samples.length}건`:item.status==="empty"?"결과 없음":"연결 실패"}</p>{item.samples.map(sample=><p key={sample.id} className="mt-1 text-xs"><a href={sample.url} target="_blank" rel="noreferrer" className="text-blue-800 underline">{sample.rank}. {sample.title}</a> {sample.postDate}</p>)}</div>)}</details>}
        {!!research?.sources.length && <details className="mb-3 text-sm text-blue-800"><summary>웹 조사 출처</summary>
          <ul className="mt-2 space-y-1">{research.sources.map(({ url, title }) => <li key={url}><a className="underline" href={url} target="_blank" rel="noreferrer">{title}</a></li>)}</ul>
        </details>}
        <details className="rounded-xl border border-slate-200 p-3"><summary className="cursor-pointer text-sm font-medium">전체 글감 및 조사 후보 ({topics.length}편)</summary><div className="mt-3">
        <p className="mb-3 text-sm text-slate-600">글감을 체크한 뒤 작성 예정 버튼을 누르면 작성 대기에 들어가요.</p>
        {queueMessage && <p role="status" className="mb-3 text-sm text-blue-900">{queueMessage}</p>}
        <div className="mb-4 flex flex-wrap gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            여행 준비 단계
            <select className={field} value={stage ?? ""} onChange={event => { setStage(event.target.value === "" ? undefined : Number(event.target.value)); setAddStage(undefined); }}>
              <option value="">전체 단계</option>
              {travelStages.map((label, index) => <option key={label} value={index}>{label}</option>)}
            </select>
          </label>
          {selectedTopicIds.size > 0 && <button type="button" className={primary} onClick={() => saveQueue([...selectedTopicIds], true)}>작성 예정 · {selectedTopicIds.size}편</button>}
        </div>
        <GroupedTopics groups={topicGroups} showHeadings showEmptyStages renderStageAction={index => {
          const selectedIds = topics.filter(topic => topic.stage === index && selectedTopicIds.has(topic.id) && topic.status === "아이디어").map(topic => topic.id);
          return <div className="flex items-center gap-1">
            <button type="button" className={iconButton} aria-label={travelStages[index] + " 글감 추가"}
              aria-expanded={addStage === index} onClick={() => setAddStage(addStage === index ? undefined : index)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button type="button" className={iconButton + " text-rose-700 disabled:opacity-35"} aria-label={travelStages[index] + " 선택 글감 삭제"}
              title="선택한 글감 삭제" disabled={!selectedIds.length} onClick={() => deleteSelectedTopics(selectedIds)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14" />
              </svg>
            </button>
          </div>;
        }} renderStageForm={index => addStage === index && <InlineTopicForm
          stage={travelStages[index]} onCancel={() => setAddStage(undefined)}
          onSave={(title, kind) => onAddTopic(visibleProjects.length === 1 ? visibleProjects[0] : selected, index, title, kind)}
        />} renderTopic={topic => <>
          {topic.status === "아이디어" ? <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-blue-700"
            aria-label={topic.title + " 선택"} checked={selectedTopicIds.has(topic.id)}
            onChange={event => toggleTopicSelection(topic.id, event.target.checked)}
          /> : <span aria-hidden="true" className="w-4 shrink-0" />}
          <TopicDetails topic={topic} regionLabel={projects.length > 1 ? topic.owner.region + (topic.owner.id === selected.id ? " 공통" : "") : undefined} />
        </>} />
        </div></details>
      </Panel>}
      {section === "글감 상태" && <Panel title="글감 진행 상태"><TravelTopicBoard key={selected.id} topics={allTopics} showRegions={projects.length>1} onOpen={t=>onWrite(t.owner,t.id)} onQueue={onSetQueued}/></Panel>}
      {section === "작성 대기" && <Panel title={`작성 대기 · ${planned.length}편`}>
        {planned.length === 0 ? <p className="text-sm text-slate-600">글감에서 작성할 글을 선택하고 작성 예정 버튼을 눌러 주세요.</p> :
          <GroupedTopics groups={groupTopics(planned)} showHeadings renderTopic={topic => <>
            <TopicDetails topic={topic} regionLabel={projects.length > 1 ? topic.owner.region + (topic.owner.id === selected.id ? " 공통" : "") : undefined} />
            <div className="flex shrink-0 gap-1">
              <button type="button" className={iconButton} title="글감 편집" aria-label={topic.title + " 글감 편집"} onClick={() => onWrite(topic.owner, topic.id)}><QueueIcon type="edit" /></button>
              <button type="button" className={iconButton + " hover:text-rose-700"} title="대기에서 빼기" aria-label={topic.title + " 대기에서 빼기"} onClick={() => saveQueue([topic.id], false)}><QueueIcon type="remove" /></button>
            </div>
          </>} />}
      </Panel>}
      {section === "여행 기록" && <Panel title="여행 기록">
        {isNhaTrang && <p className="whitespace-pre-line text-sm leading-7">{nhaTrangExperience}</p>}
        <TripActivity key={"activity/" + selected.id} value={activityFor(selected)} onSave={details => onSaveActivity(selected, details)} />
        <TripNotes key={"notes/" + selected.id} destination={selected} />
      </Panel>}
      {section === "사진 보관함" && <>
        <TripLibrary key={selected.id} fixedDestination={selected} />
        <Panel title="촬영 체크리스트">
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>객실 전체와 이동 통로, 침대와 펼친 소파베드</li>
            <li>별도 샤워 공간과 실제 전망</li>
            <li>키즈클럽 입구, 보호자 동반 안내, 촬영이 허용된 활동</li>
            <li>골프장 표지와 실제 코스, 개인정보를 가린 비용 영수증</li>
          </ul>
        </Panel>
      </>}
      {section === "작성 규칙" && <Panel title="작성 규칙">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="font-semibold">스튜디오 공통</dt><dd className="mt-1">했어요체, 짧은 문단, 실제 경험과 출처, 제휴 표시</dd></div>
          <div><dt className="font-semibold">글 유형별</dt><dd className="mt-1">정보형의 핵심 답변, 비교형의 동일 조건, 예약유도형의 객실·상품 선택 조건</dd></div>
          <div><dt className="font-semibold">상품 유형별</dt><dd className="mt-1">숙소의 정원과 침대, 풀빌라의 침실과 공용 공간, 골프·투어의 포함 비용과 이용 조건</dd></div>
        </dl>
        <div className="mt-4"><TemplateSettings storageScope="independent-travel" /></div>
      </Panel>}
      {section === "성과" && <Panel title="발행 성과">
        <p className="text-sm">완료로 표시한 글 {published}편</p>
        {published === 0 && <p className="mt-2 text-sm text-[#665174]">발행한 글을 글감에서 완료로 표시하면 이곳에 나타나요.</p>}
        <ul className="mt-3 divide-y">{allTopics.filter(topic => topic.status === "발행 완료").map(topic => <li key={topic.id} className="py-3 text-sm">
          {projects.length > 1 && <p className="mb-1 text-xs text-blue-800">{topic.owner.region}</p>}
          <PerformanceEntry topic={topic} />
        </li>)}</ul>
      </Panel>}
    </>}
  </section>;
}

function TripActivity({ value, onSave }: { value: string; onSave: (details: string) => boolean }) {
  const [draft, setDraft] = useState<string>();
  const [message, setMessage] = useState("");

  return <section className="mt-4 space-y-3 rounded-xl border border-blue-100 p-4" aria-label="관심 활동이나 직접 이용한 경험">
    {draft === undefined ? <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">관심 활동이나 직접 이용한 경험</h4>
        <button type="button" className={secondary} onClick={() => { setDraft(value); setMessage(""); }}>{value ? "수정" : "활동이나 경험 추가"}</button>
      </div>
      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{value || "아직 입력한 활동이나 경험이 없어요."}</p>
    </> : <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      if (!onSave(draft)) {
        setMessage("변경 내용을 저장할 수 없어요. 다시 시도해 주세요.");
        return;
      }
      setDraft(undefined);
      setMessage("활동과 경험을 업데이트했어요.");
    }}>
      <label className="grid gap-2 text-sm font-semibold">관심 활동이나 직접 이용한 경험
        <textarea className={field + " font-normal"} rows={5} maxLength={1500} value={draft} onChange={event => { setDraft(event.target.value); setMessage(""); }} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className={primary} type="submit">저장</button>
        <button className={secondary} type="button" onClick={() => { setDraft(undefined); setMessage(""); }}>취소</button>
      </div>
    </form>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}

function TripNotes({ destination }: { destination: TripDestination }) {
  const key = "pickmom-trip-notes/" + destination.id;
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    try {
      setNotes(localStorage.getItem(key) ?? "");
    } catch {
      setMessage("저장된 기록을 불러올 수 없어요.");
    }
  }, [key]);

  return <form className="mt-4 space-y-3" onSubmit={event => {
    event.preventDefault();
    try {
      localStorage.setItem(key, notes);
      setMessage("여행 기록을 저장했어요.");
    } catch {
      setMessage("여행 기록을 저장할 수 없어요.");
    }
  }}>
    <label className="grid gap-2 text-sm">내 여행 메모
      <textarea className={field} rows={5} value={notes} onChange={event => {
        setNotes(event.target.value);
        setMessage("");
      }} placeholder="직접 이용한 숙소, 골프, 투어와 기억해 둘 경험을 기록하세요." />
    </label>
    <button className={primary}>기록 저장</button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>;
}

function PerformanceEntry({ topic }: { topic: DashboardTopic }) {
  const fields = [["impressions", "링크 노출"], ["clicks", "링크 클릭"], ["bookings", "예약"], ["revenue", "확정 수익"], ["currency", "통화"]] as const;
  const [values, setValues] = useState({ impressions: "", clicks: "", bookings: "", revenue: "", currency: "" });
  const [message, setMessage] = useState("");
  const key = "pickmom-trip-studio-performance/" + topic.id;
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) setValues(JSON.parse(saved));
    } catch {
      setMessage("저장된 성과를 불러올 수 없어요.");
    }
  }, [key]);
  const impressions = Number(values.impressions);
  const clicks = Number(values.clicks);
  const ctr = impressions > 0 && values.clicks !== "" && clicks <= impressions ? `${(100 * clicks / impressions).toFixed(2)}%` : "미집계";
  const epc = clicks > 0 && values.revenue !== "" && /^[A-Z]{3}$/.test(values.currency) ? `${(Number(values.revenue) / clicks).toFixed(2)} ${values.currency}` : "미집계";
  return <details>
    <summary className="cursor-pointer font-medium">{topic.title}</summary>
    <form className="mt-3 space-y-2" onSubmit={event => {
      event.preventDefault();
      try {
        localStorage.setItem(key, JSON.stringify(values));
        setMessage("성과를 저장했어요.");
      } catch {
        setMessage("성과를 저장할 수 없어요.");
      }
    }}>
      <div className="grid gap-2 sm:grid-cols-3">
        {fields.map(([name, label]) => <label key={name} className="grid gap-1 text-xs">{label}
          <input className={field} type={name === "currency" ? "text" : "number"} min={0} step={name === "revenue" ? "any" : 1}
            pattern={name === "currency" ? "[A-Z]{3}" : undefined} placeholder={name === "currency" ? "KRW" : undefined}
            value={values[name]} onChange={event => {
              const value = event.target.value;
              setValues(previous => ({ ...previous, [name]: name === "currency" ? value.trim().toUpperCase() : value }));
              setMessage("");
            }} />
        </label>)}
      </div>
      <p>CTR {ctr} · EPC {epc}</p>
      <button className={secondary}>성과 저장</button>
      {message && <p role="status">{message}</p>}
    </form>
  </details>;
}
