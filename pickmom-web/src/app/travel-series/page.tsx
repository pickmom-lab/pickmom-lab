"use client";

import { useEffect, useState, type FormEvent } from "react";
import { TemplateSettings } from "../components/travel-template";

type Kind = "예약형" | "비교형" | "정보형";
type Topic = { id: string; title: string; kind: Kind; status: "예정" | "완료"; note: string };
type Series = { id: string; title: string; region: string; topics: Topic[] };
type Workspace = { series: Series[]; activeId: string };
const kinds: Kind[] = ["예약형", "비교형", "정보형"];
const storage = "pickmom-independent-travel-series-v1";
const initial: Workspace = {
  activeId: "alma-series",
  series: [{ id: "alma-series", region: "나트랑", title: "알마 리조트 가족여행", topics: [
    { id: "alma-four", title: "알마 리조트 4인 가족 객실 예약 전 확인할 조건", kind: "예약형", status: "예정", note: "4인은 여행 일행의 인원입니다. 실제 예약 정원과 아동 나이 조건을 공식 자료에서 확인합니다." },
    { id: "alma-comparison", title: "알마 리조트 4인과 6인 가족 객실 선택 기준", kind: "비교형", status: "예정", note: "침실 수, 침대 구성, 아동 기준을 동일 조건으로 비교합니다." },
    { id: "alma-six", title: "알마 리조트 6인 가족 객실 예약 전 확인할 조건", kind: "예약형", status: "예정", note: "공식 객실명과 예약 상품명을 대조하고 인원별 조건을 확인합니다." },
    { id: "alma-family", title: "알마 리조트 아이와 가기 전 확인할 시설과 이용 조건", kind: "정보형", status: "예정", note: "키즈클럽, 수영장, 이동 동선을 공식 안내에서 확인합니다." },
  ] }],
};
const panel = "rounded-2xl border border-[#e6dfe9] bg-white";
const field = "mt-1 w-full rounded-lg border border-[#d8cedd] bg-white px-3 py-2.5 text-sm";
const primary = "rounded-lg bg-[#604773] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4e375f]";
const secondary = "rounded-lg border border-[#d8cedd] px-3 py-2.5 text-sm font-medium text-[#604773] hover:bg-[#f6f1f8] disabled:opacity-35";

export default function IndependentTravelSeries() {
  const [workspace, setWorkspace] = useState(initial);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<"series" | "templates">("series");
  const [seriesForm, setSeriesForm] = useState(false);
  const [topicForm, setTopicForm] = useState<"new" | Topic>();
  const [filter, setFilter] = useState<"전체" | Topic["status"]>("전체");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storage);
      if (saved) setWorkspace(JSON.parse(saved) as Workspace);
    } catch {
      setNotice("저장된 연재를 불러오지 못했어요.");
    }
    setReady(true);
  }, []);

  const active = workspace.series.find((item) => item.id === workspace.activeId);
  const count = workspace.series.reduce((sum, item) => sum + item.topics.length, 0);
  const completed = workspace.series.reduce((sum, item) => sum + item.topics.filter((topic) => topic.status === "완료").length, 0);
  const topics = active?.topics || [];
  const visible = filter === "전체" ? topics : topics.filter((topic) => topic.status === filter);

  function save(next: Workspace) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      setWorkspace(next);
      setNotice("");
      return true;
    } catch {
      setNotice("브라우저에 저장하지 못했어요. 입력 내용을 확인한 뒤 다시 시도해 주세요.");
      return false;
    }
  }

  function updateTopics(next: Topic[]) {
    return save({ ...workspace, series: workspace.series.map((item) => item.id === active?.id ? { ...item, topics: next } : item) });
  }

  function addSeries(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = String(values.get("title")).trim();
    const region = String(values.get("region")).trim();
    if (!title || !region) return;
    const series = { id: crypto.randomUUID(), title, region, topics: [] };
    if (save({ series: [series, ...workspace.series], activeId: series.id })) {
      setSeriesForm(false);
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
    const topic: Topic = { id: existing?.id || crypto.randomUUID(), title, kind, status: existing?.status || "예정", note: String(values.get("note")).trim() };
    if (updateTopics(existing ? topics.map((item) => item.id === existing.id ? topic : item) : [...topics, topic])) {
      setTopicForm(undefined);
      if (!existing) setFilter("전체");
    }
  }

  function shift(id: string, delta: number) {
    const index = topics.findIndex((topic) => topic.id === id);
    if (index < 0 || !topics[index + delta]) return;
    const next = [...topics];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    updateTopics(next);
  }

  const edited = topicForm && topicForm !== "new" ? topicForm : undefined;
  return <main className="min-h-screen bg-[#f7f4f8] text-[#292330]">
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-7 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold text-[#685875]">PICKMOM LAB</p><h1 className="mt-1 text-3xl font-bold tracking-tight">여행 연재 관리</h1></div>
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
          {([["시리즈", workspace.series.length], ["작성 예정", count - completed], ["완료", completed]] as const).map(([label, value]) =>
            <div key={label}><dt className="text-xs text-[#6e6175]">{label}</dt><dd className="mt-1 text-xl font-bold">{value}</dd></div>)}
        </dl>
        {seriesForm && <form onSubmit={addSeries} className={panel + " space-y-3 p-4"}>
          <h2 className="font-bold">새 여행 시리즈</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">시리즈 이름<input name="title" required maxLength={100} className={field} placeholder="예: 다낭 가족여행" /></label>
            <label className="text-sm">여행지<input name="region" required maxLength={60} className={field} placeholder="예: 다낭" /></label>
          </div>
          <div className="flex gap-2"><button className={primary}>만들기</button><button type="button" className={secondary} onClick={() => setSeriesForm(false)}>취소</button></div>
        </form>}
        <div className="grid items-start gap-4 md:grid-cols-[minmax(12rem,0.75fr)_minmax(0,2fr)]">
          <section className={panel + " p-4"} aria-labelledby="all-series">
            <h2 id="all-series" className="mb-3 font-bold">전체 시리즈</h2>
            <ul className="space-y-2">
              {workspace.series.map((item) => {
                const done = item.topics.filter((topic) => topic.status === "완료").length;
                return <li key={item.id}><button type="button" aria-pressed={item.id === active?.id} onClick={() => {
                  if (save({ ...workspace, activeId: item.id })) { setTopicForm(undefined); setFilter("전체"); }
                }} className={`w-full rounded-xl border p-3 text-left ${item.id === active?.id ? "border-[#a994b7] bg-[#f3edf7]" : "border-[#e6dfe9] hover:bg-[#faf7fb]"}`}>
                  <span className="block break-words text-sm font-bold">{item.title}</span>
                  <span className="mt-1 block text-xs text-[#6e6175]">{item.region} · {done}/{item.topics.length}편 완료</span>
                </button></li>;
              })}
            </ul>
          </section>
          {active && <section className={panel + " min-w-0 overflow-hidden"} aria-labelledby="series-topics">
            <header className="border-b border-[#e6dfe9] p-4 sm:p-5">
              <p className="text-xs text-[#6e6175]">{active.region}</p>
              <div className="mt-1 flex items-start justify-between gap-3">
                <div className="min-w-0"><h2 id="series-topics" className="break-words text-lg font-bold">{active.title}</h2><p className="mt-1 text-xs text-[#6e6175]">내가 쓸 글감 · {topics.length}편</p></div>
                <button className={primary + " shrink-0"} aria-expanded={Boolean(topicForm)} onClick={() => setTopicForm(topicForm ? undefined : "new")}>글감 추가</button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2" aria-label="글감 상태">
                {(["전체", "예정", "완료"] as const).map((value) => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === value ? "bg-[#604773] text-white" : "bg-[#f3edf7] text-[#604773]"}`}>{value === "예정" ? "작성 예정" : value}</button>)}
              </div>
            </header>
            {topicForm && <form key={edited?.id || "new"} onSubmit={saveTopic} className="space-y-3 border-b border-[#e6dfe9] bg-[#faf7fb] p-4">
              <h3 className="font-bold">{edited ? "글감 수정" : "내가 쓸 글감 추가"}</h3>
              <label className="block text-sm">글감 제목<input name="title" defaultValue={edited?.title} required maxLength={140} className={field} /></label>
              <label className="block text-sm">글 유형<select name="kind" defaultValue={edited?.kind || "예약형"} className={field}>{kinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
              <label className="block text-sm">기획 메모<textarea name="note" defaultValue={edited?.note} rows={2} maxLength={1000} className={field} /></label>
              <div className="flex gap-2"><button className={primary}>저장</button><button type="button" className={secondary} onClick={() => setTopicForm(undefined)}>취소</button></div>
            </form>}
            {visible.length ? <ol className="divide-y divide-[#e6dfe9]">
              {visible.map((topic) => {
                const index = topics.indexOf(topic);
                return <li key={topic.id} className="grid grid-cols-[1.65rem_minmax(0,1fr)] gap-2 p-4 sm:p-5">
                  <span className="text-sm font-bold text-[#6e6175]">{index + 1}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#604773]">{topic.kind} · {topic.status === "예정" ? "작성 예정" : "완료"}</p>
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
