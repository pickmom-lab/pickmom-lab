"use client";

import { useEffect, useState } from "react";
import { DATALAB_URL, MARKET_DICTIONARY_VERSION, parseTop500, rankTravelMarkets, type RankSnapshot } from "../travel-series/datalab-top500";

type Stored = { snapshot: RankSnapshot; overrides: Record<string,string>; dictionary: number };
const key = "pickmom-travel-datalab-top500-v1";
export default function TravelDatalabTop500({ onSelect }: { onSelect: (country:string, region:string) => void }) {
  const [date,setDate]=useState("");
  const [raw,setRaw]=useState("");
  const [history,setHistory]=useState<Stored[]>([]);
  const [active,setActive]=useState("");
  const [message,setMessage]=useState("");
  const [ready,setReady]=useState(false);
  const [countryEdits,setCountryEdits]=useState<Record<string,string>>({});
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem(key) || "[]") as Stored[];
      if (Array.isArray(saved)) {setHistory(saved);setActive(saved[0]?.snapshot.date ?? "");}
    } catch {setMessage("저장된 목록을 불러오지 못했어요.");}
    setReady(true);
  },[]);
  const selected=history.find(item=>item.snapshot.date===active);
  const result=selected?rankTravelMarkets(selected.snapshot.rows,selected.overrides):undefined;
  const persist=(next:Stored[])=>{
    try {localStorage.setItem(key,JSON.stringify(next));setHistory(next);return true;}
    catch {setMessage("브라우저 저장 공간을 확인해 주세요. 기존 목록은 유지합니다.");return false;}
  };
  function analyze() {
    try {
      if (!date || date>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"})) throw new Error("실제 조회 기준일을 선택해 주세요.");
      const rows=parseTop500(raw);
      if(history.some(item=>item.snapshot.date===date) && !window.confirm("같은 날짜의 목록을 교체할까요?"))return;
      const next:Stored={snapshot:{category:"해외여행",date,source:DATALAB_URL,rows},overrides:{},dictionary:MARKET_DICTIONARY_VERSION};
      if(persist([next,...history.filter(item=>item.snapshot.date!==date)].sort((a,b)=>b.snapshot.date.localeCompare(a.snapshot.date)))){
        setActive(date);setRaw("");setCountryEdits({});setMessage("1~500위 전체를 저장했어요. 국가 미분류 항목은 아래에서 확인할 수 있어요.");
      }
    } catch(e) {setMessage(e instanceof Error?e.message:"목록을 확인해 주세요.");}
  }
  function assign(keyword:string) {
    if(!selected)return;
    const country=countryEdits[keyword]?.trim();
    if(!country)return;
    const next={...selected,overrides:{...selected.overrides,[keyword]:country}};
    if(persist(history.map(item=>item.snapshot.date===active?next:item)))setMessage("분류를 저장했어요.");
  }
  return <section className="rounded-2xl border border-blue-100 bg-white p-4 md:p-6 space-y-4">
    <h3 className="text-lg font-semibold">네이버 데이터랩 · 해외여행 TOP 500</h3>
    <p className="text-sm text-slate-600">여가/생활편의 &gt; 해외여행의 같은 날짜 1~500위 원본을 등록하면 국가·지역별 콘텐츠 제작 우선순위를 계산합니다. 장기 해외여행이나 상위 카테고리 순위와 섞지 마세요.</p>
    <a href={DATALAB_URL} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-800 underline">네이버 데이터랩 원본 열기</a>
    <p className="text-xs text-slate-600">현재 공식 순위 API 자동 수집 미연결. 원본을 복사하거나 순위·검색어 TSV/CSV 파일을 직접 등록하세요. 원본 500개가 없으면 순위를 생성하지 않습니다.</p>
    <label className="block text-sm">조회 기준일 <input type="date" className="ml-2 rounded-lg border p-2" value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label className="block text-sm">순위와 검색어 <textarea className="mt-1 w-full rounded-lg border p-3 text-sm" rows={5} value={raw} onChange={e=>setRaw(e.target.value)} placeholder={"1 검색어\n2 검색어\n…\n500 검색어"}/></label>
    <label className="block text-sm">CSV / TSV / TXT 파일 <input className="mt-1 block max-w-full text-xs" type="file" accept=".csv,.tsv,.txt" onChange={async e=>{const file=e.target.files?.[0];if(file){if(file.size>1024*1024){setMessage("1MB 이하의 텍스트 파일을 선택해 주세요.");return;}setRaw(await file.text());}}}/></label>
    <button type="button" disabled={!ready||!raw.trim()||!date} onClick={analyze} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">500개 검증하고 국가 선정</button>
    {message&&<p role="status" className="text-sm text-slate-700">{message}</p>}
    {history.length>0&&<label className="block text-sm">저장된 조사 <select className="ml-2 rounded-lg border p-2" value={active} onChange={e=>{setActive(e.target.value);setCountryEdits({});}}>{history.map(item=><option key={item.snapshot.date}>{item.snapshot.date}</option>)}</select></label>}
    {result&&selected&&<div className="space-y-3">
      <p className="text-sm font-medium">분류 {result.classified}/500개 · 미분류 {result.unclassified.length}개 · {selected.snapshot.date}</p>
      <p className="text-xs text-slate-600">제작 우선순위는 501−순위 점수 합계 기준의 내부 지표입니다. 클릭량·검색량·예약수 또는 공식 국가 순위가 아닙니다. 홍콩·마카오·괌·사이판은 여행 시장으로 별도 집계합니다.</p>
      {result.countries.map((item,index)=><article key={item.country} className="rounded-xl border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{index+1}. {item.country}</h4><span className="text-xs text-slate-600">{item.count}개 · TOP100 {item.top100}개 · 최고 {item.bestRank}위 · {item.score}점</span></div>
        <p className="mt-2 text-sm">{item.keywords.slice(0,5).map(row=>row.rank+"위 "+row.keyword).join(" · ")}</p>
        <div className="mt-2 flex flex-wrap gap-2">{(item.regions.length?item.regions:[item.country]).map(region=><button type="button" key={region} onClick={()=>onSelect(item.country,region)} className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs text-blue-900">{region} 글감 기획</button>)}</div>
        <details className="mt-2 text-xs"><summary>전체 집계 키워드 {item.count}개</summary><ol className="mt-2 space-y-2">{item.keywords.map(row=><li key={row.rank}>{row.rank}위 {row.keyword}</li>)}</ol></details>
      </article>)}
      <details className="text-sm"><summary>미분류 {result.unclassified.length}개 · 직접 분류</summary><p className="my-2 text-xs text-slate-600">국가가 불분명하거나 여러 나라를 포함한 항목은 추정 집계하지 않습니다.</p>
        {result.unclassified.map(row=><div className="my-2 flex flex-wrap items-center gap-2" key={row.rank}><span>{row.rank}위 {row.keyword}</span><input className="min-w-0 w-28 rounded border p-1" placeholder="국가/지역" value={countryEdits[row.keyword]??""} onChange={e=>setCountryEdits(old=>({...old,[row.keyword]:e.target.value}))}/><button type="button" className="text-blue-800 underline" onClick={()=>assign(row.keyword)}>저장</button></div>)}
      </details>
    </div>}
  </section>;
}
