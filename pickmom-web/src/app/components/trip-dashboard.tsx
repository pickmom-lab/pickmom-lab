"use client";

import { useEffect, useState, type ReactNode } from "react";
import { nhaTrangExperience, travelStages } from "./nha-trang-plan";
import { destinationId, listDestinations, nhaTrang, saveDestination, type TripDestination } from "./trip-photo-library";
import TripLibrary from "./trip-library";
import { TemplateSettings } from "./travel-template";

type DashboardTopic = { id: string; title: string; status: string; stage?: number; intent: string };
type Props = {
  topicsFor: (destination: TripDestination) => DashboardTopic[];
  publishedFor: (destination: TripDestination) => number;
  onWrite: (destination: TripDestination, topicId: string) => void;
  onPlan: (destination: TripDestination, stage?: number) => void;
  onManageSeries: () => void;
};

const tabs = ["개요", "글감", "여행 기록", "사진 보관함", "작성 규칙", "성과"] as const;
type Section = typeof tabs[number];
const field = "min-w-0 rounded-lg border border-[#DDD4E2] bg-white px-3 py-2 text-sm";
const secondary = "rounded-lg border border-[#DDD4E2] bg-white px-3 py-2 text-sm font-medium text-[#553F62]";
const primary = "rounded-lg bg-[#665174] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const activeDestinationKey = "pickmom-trip-studio-active";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-[#E9E2EC] bg-white p-5 md:p-6">
    <h3 className="mb-4 text-base font-semibold text-[#302539]">{title}</h3>
    {children}
  </section>;
}

export default function TripDashboard({ topicsFor, publishedFor, onWrite, onPlan, onManageSeries }: Props) {
  const [destinations, setDestinations] = useState([nhaTrang]);
  const [selected, setSelected] = useState<TripDestination>();
  const [section, setSection] = useState<Section>("개요");
  const [stage, setStage] = useState<number>();
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    listDestinations().then(items => {
      setDestinations(items);
      const activeId = sessionStorage.getItem(activeDestinationKey);
      setSelected(items.find(item => item.id === activeId));
    }).catch(() => setError("저장된 여행지를 불러올 수 없어요."));
  }, []);

  function open(item: TripDestination) {
    sessionStorage.setItem(activeDestinationKey, item.id);
    setSelected(item);
    setSection("개요");
    setStage(undefined);
  }

  async function add() {
    setSaving(true);
    setError("");
    try {
      const id = destinationId(country, region);
      const existing = destinations.find(item => item.id === id);
      if (existing) {
        open(existing);
      } else {
        await saveDestination(country, region);
        const updated = await listDestinations();
        setDestinations(updated);
        const saved = updated.find(item => item.id === id);
        if (saved) open(saved);
      }
      setAdding(false);
      setRegion("");
    } catch {
      setError("여행지를 저장할 수 없어요. 브라우저 저장 설정을 확인해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  const topics = selected ? topicsFor(selected) : [];
  const published = selected ? publishedFor(selected) : 0;
  const planned = topics.filter(topic => topic.status === "작성 예정" || topic.status === "작성 시작");
  const isNhaTrang = selected?.id === nhaTrang.id;

  return <section className="mx-auto max-w-6xl space-y-5 pb-8" aria-label="PICKMOM TRIP STUDIO">
    <header className="rounded-3xl bg-[#44324E] px-6 py-8 text-white md:px-10 md:py-10">
      <p className="text-sm font-semibold tracking-wide text-[#E5D9EC]">PICKMOM TRIP STUDIO</p>
      {selected && <button className="mt-5 block text-sm text-[#E5D9EC] underline underline-offset-4" onClick={() => {
        sessionStorage.removeItem(activeDestinationKey);
        setSelected(undefined);
      }}>모든 여행지</button>}
      <h2 className="mt-3 text-3xl font-semibold md:text-4xl">{selected ? `${selected.country} ${selected.region}` : "여행 콘텐츠 현황"}</h2>
      <p className="mt-3 text-sm text-[#E5D9EC]">{selected ? (isNhaTrang ? "알마 리조트 · 골프 · 가족여행" : "여행 기록과 글감을 한곳에서 관리하세요.") : "여행지를 열어 여행 준비 단계, 기록, 사진과 발행 계획을 확인하세요."}</p>
    </header>
    {error && <p className="rounded-lg border border-rose-200 bg-white p-3 text-sm text-rose-800" role="status">{error}</p>}
    {!selected ? <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">관리 중인 여행시리즈</h3>
        <div className="flex gap-2"><button className={secondary} onClick={onManageSeries}>저장된 연재 관리</button>
          <button className={primary} onClick={() => setAdding(value => !value)}>{adding ? "닫기" : "여행지 추가"}</button></div>
      </div>
      {adding && <form className="flex flex-wrap gap-3 rounded-xl border bg-white p-4" onSubmit={event => { event.preventDefault(); void add(); }}>
        <label className="grid gap-1 text-xs">국가<input className={field} required list="studio-countries" value={country} onChange={event => setCountry(event.target.value)} placeholder="예: 베트남" /></label>
        <datalist id="studio-countries">{Array.from(new Set(destinations.map(item => item.country))).map(name => <option key={name} value={name} />)}</datalist>
        <label className="grid gap-1 text-xs">지역<input className={field} required value={region} onChange={event => setRegion(event.target.value)} placeholder="예: 푸꾸옥" /></label>
        <button className={primary + " self-end"} disabled={saving || !country.trim() || !region.trim()}>여행지 저장</button>
      </form>}
      {Array.from(new Set(destinations.map(item => item.country))).map(name => <section key={name} aria-label={name}>
        <h4 className="mb-2 text-sm font-semibold text-[#665174]">{name}</h4>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.filter(item => item.country === name).map(item => {
            const total = topicsFor(item).length;
            const done = publishedFor(item);
            return <button key={item.id} onClick={() => open(item)} className="rounded-2xl border border-[#E9E2EC] bg-white p-5 text-left hover:border-[#8D789C]">
              <span className="block text-xl font-semibold">{item.region}</span>
              {item.id === nhaTrang.id && <span className="mt-1 block text-xs text-[#665174]">알마 리조트 · 골프 · 가족여행</span>}
              <span className="mt-4 block text-sm text-[#665174]">{done} / {total}편 발행</span>
            </button>;
          })}
        </div>
      </section>)}
    </> : <>
      <nav aria-label="여행 프로젝트 메뉴" className="flex flex-wrap gap-2">
        {tabs.map(tab => <button key={tab} onClick={() => { setSection(tab); setStage(undefined); }} aria-pressed={section === tab} className={section === tab ? primary : secondary}>{tab}</button>)}
      </nav>
      {section === "개요" && <>
        <dl className="grid grid-cols-3 gap-3">
          {[["전체 글감", topics.length], ["작성 대기", planned.length], ["발행 완료", published]].map(([label, count]) => <div key={label} className="rounded-2xl border border-[#E9E2EC] bg-white p-4 md:p-6">
            <dt className="text-xs text-[#665174] md:text-sm">{label}</dt><dd className="mt-1 text-2xl font-semibold">{count}편</dd>
          </div>)}
        </dl>
        <Panel title="여행 준비 7단계">
          <ol className="grid gap-2 sm:grid-cols-2">
            {travelStages.map((label, index) => <li key={label}>
              <button className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E9E2EC] px-4 py-3 text-left text-sm hover:bg-[#F7F2FA]" onClick={() => { setStage(index); setSection("글감"); }}>
                <span>{index + 1}. {label}</span><span className="text-[#665174]">{topics.filter(topic => topic.stage === index).length}편</span>
              </button>
            </li>)}
          </ol>
        </Panel>
        {planned.length > 0 && <Panel title="우선 작성할 글">
          <ol className="divide-y">{planned.slice(0, 3).map(topic => <li key={topic.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>{topic.title}</span><button className={secondary} onClick={() => onWrite(selected, topic.id)}>글감 열기</button>
          </li>)}</ol>
          <button className={secondary + " mt-3"} onClick={() => setSection("글감")}>전체 글감 보기</button>
        </Panel>}
      </>}
      {section === "글감" && <Panel title={stage === undefined ? "글감 목록" : travelStages[stage]}>
        <div className="mb-4 flex flex-wrap gap-2">
          {stage !== undefined && <button className={secondary} onClick={() => setStage(undefined)}>전체 글감</button>}
          <button className={primary} onClick={() => onPlan(selected, stage)}>글감 기획</button>
        </div>
        <ul className="divide-y">{topics.filter(topic => stage === undefined || topic.stage === stage).map(topic => <li key={topic.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div><p className="text-xs text-[#665174]">{topic.status}</p><p className="mt-1 text-sm font-medium">{topic.title}</p></div>
          <button className={secondary} onClick={() => onWrite(selected, topic.id)}>글감 열기</button>
        </li>)}</ul>
        {!topics.some(topic => stage === undefined || topic.stage === stage) && <p className="text-sm text-[#665174]">아직 등록된 글감이 없어요.</p>}
      </Panel>}
      {section === "여행 기록" && <Panel title="여행 기록">
        {isNhaTrang && <p className="whitespace-pre-line text-sm leading-7">{nhaTrangExperience}</p>}
        <TripNotes key={selected.id} destination={selected} />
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
          <div><dt className="font-semibold">글 유형별</dt><dd className="mt-1">정보형의 핵심 답변, 비교형의 동일 조건, 예약형의 선택 기준</dd></div>
          <div><dt className="font-semibold">상품 유형별</dt><dd className="mt-1">숙소의 정원과 침대, 풀빌라의 침실과 공용 공간, 골프·투어의 포함 비용과 이용 조건</dd></div>
        </dl>
        <div className="mt-4"><TemplateSettings storageScope="independent-travel" /></div>
      </Panel>}
      {section === "성과" && <Panel title="발행 성과">
        <p className="text-sm">완료로 표시한 글 {published}편</p>
        {published === 0 && <p className="mt-2 text-sm text-[#665174]">발행한 글을 글감에서 완료로 표시하면 이곳에 나타나요.</p>}
        <ul className="mt-3 divide-y">{topics.filter(topic => topic.status === "발행 완료").map(topic => <li key={topic.id} className="py-3 text-sm">
          <PerformanceEntry topic={topic} />
        </li>)}</ul>
      </Panel>}
    </>}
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
