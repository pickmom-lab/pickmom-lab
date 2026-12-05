"use client";

import { useEffect, useMemo, useState } from "react";
import { DATALAB_URL, LATEST_RANK_CACHE_KEY, LEGACY_RANK_CACHE_KEY, koreaDate, isTodayRanking, readLatestRankCache, replaceLatestRankCache, parseTop500, rankTravelMarkets, classifyTravelKeyword, type LatestRankCache } from "../travel-series/datalab-top500";

import { makeTravelTrendSeed, type TravelTrendSeed } from "../travel-series/travel-trend-seed";

export default function TravelDatalabTop500({ onSelect, registered = [] }: { onSelect: (country:string, region:string, trend?:TravelTrendSeed) => void; registered?: {country:string;region:string}[] }) {
  const [date,setDate]=useState("");
  const [today,setToday]=useState("");
  const [raw,setRaw]=useState("");
  const [selected,setSelected]=useState<LatestRankCache>();
  const [message,setMessage]=useState("");
  const [ready,setReady]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [countryEdits,setCountryEdits]=useState<Record<string,string>>({});
  useEffect(()=>{
    const current=koreaDate();
    setToday(current);setDate(current);
    try {
      const latest=localStorage.getItem(LATEST_RANK_CACHE_KEY);
      const legacy=localStorage.getItem(LEGACY_RANK_CACHE_KEY);
      const parse=(value:string|null):unknown=>{try{return value?JSON.parse(value):undefined;}catch{return undefined;}};
      const previous=parse(legacy);
      const candidates=[parse(latest),...(Array.isArray(previous)?previous:[previous])];
      const cache=readLatestRankCache(candidates,current);
      if(cache){
        setSelected(cache);
        // Save first. Only then remove the superseded history; do not rewrite on each page visit.
        if(legacy || !latest){
          localStorage.setItem(LATEST_RANK_CACHE_KEY,JSON.stringify(cache));
          if(legacy)localStorage.removeItem(LEGACY_RANK_CACHE_KEY);
        }
      }
    } catch {setMessage("저장된 추천을 불러오거나 정리하지 못했어요. 새 원본을 등록할 수 있습니다.");}
    setReady(true);
    const refreshDate=()=>setToday(koreaDate());
    window.addEventListener("focus",refreshDate);
    document.addEventListener("visibilitychange",refreshDate);
    return ()=>{window.removeEventListener("focus",refreshDate);document.removeEventListener("visibilitychange",refreshDate);};
  },[]);
  const result=useMemo(()=>selected?rankTravelMarkets(selected.snapshot.rows,selected.overrides):undefined,[selected]);
  const persist=(next:LatestRankCache)=>{
    try {
      localStorage.setItem(LATEST_RANK_CACHE_KEY,JSON.stringify(next));
      setSelected(next);
      try{localStorage.removeItem(LEGACY_RANK_CACHE_KEY);}catch{/* latest cache remains valid */}
      return true;
    }
    catch {setMessage("브라우저 저장 공간을 확인해 주세요. 이전 추천은 유지합니다.");return false;}
  };
  function analyze() {
    try {
      const current=koreaDate();setToday(current);
      const rows=parseTop500(raw);
      const next=replaceLatestRankCache(selected,date,rows,current);
      if(persist(next)){
        setRaw("");setExpanded(false);setCountryEdits({});
        setMessage("최신 추천을 갱신했어요. 이전 순위는 누적 보관하지 않습니다.");
      }
    } catch(e) {setMessage(e instanceof Error?e.message:"목록을 확인해 주세요.");}
  }
  function assign(keyword:string) {
    if(!selected)return;
    const country=countryEdits[keyword]?.trim();
    if(!country||country.length>60)return;
    const next={...selected,overrides:{...selected.overrides,[keyword]:country}};
    if(persist(next))setMessage("현재 추천의 분류를 수정했어요.");
  }
  const hasProject=(country:string,region:string)=>registered.some(item=>item.country===country&&item.region===region);
  const fresh=Boolean(selected&&today&&isTodayRanking(selected,today));
  return <section className="rounded-2xl border border-blue-100 bg-white p-4 md:p-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-lg font-semibold">오늘의 추천 여행지</h3>
      {selected&&<span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">{fresh?"오늘 조회분":"이전 조회분"} · {selected.snapshot.date}</span>}
    </div>
    <p className="text-sm text-slate-600">네이버 데이터랩 해외여행 TOP 500을 기준으로 제작할 나라와 지역을 추천해요. 최신 조회분만 유지하며 선택한 여행지만 프로젝트에 등록합니다.</p>
    {!selected?<p className="rounded-xl bg-slate-50 p-3 text-sm">아직 확인된 원본 순위가 없어요. 아래에서 1~500위를 등록하면 추천을 확인할 수 있습니다.</p>:!fresh&&<p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">오늘 원본이 아직 등록되지 않았어요. 현재는 {selected.snapshot.date} 기준 추천입니다.</p>}
    <details open={!selected||undefined} className="rounded-xl border border-slate-200 p-3">
      <summary className="cursor-pointer text-sm font-semibold">최신 순위 갱신</summary>
      <div className="mt-3 space-y-3">
        <a href={DATALAB_URL} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-800 underline">네이버 데이터랩 원본 열기</a>
        <p className="text-xs text-slate-600">여가/생활편의 &gt; 해외여행, 동일 기준일 1~500위. 자동 수집은 아직 미연결이에요. 원본을 직접 붙여넣거나 파일로 등록해 주세요.</p>
        <label className="block text-sm">조회 기준일 <input type="date" className="ml-2 rounded-lg border p-2" value={date} max={today||undefined} onChange={e=>setDate(e.target.value)}/></label>
        <label className="block text-sm">순위와 검색어 <textarea className="mt-1 w-full rounded-lg border p-3 text-sm" rows={5} maxLength={250000} value={raw} onChange={e=>setRaw(e.target.value)} placeholder={"1 검색어\n2 검색어\n…\n500 검색어"}/></label>
        <label className="block text-sm">CSV / TSV / TXT 파일 <input className="mt-1 block max-w-full text-xs" type="file" accept=".csv,.tsv,.txt" onChange={async e=>{const file=e.target.files?.[0];if(file){if(file.size>1024*1024){setMessage("1MB 이하의 텍스트 파일을 선택해 주세요.");return;}try{setRaw(await file.text());}catch{setMessage("파일을 읽을 수 없어요.");}}}}/></label>
        <button type="button" disabled={!ready||!raw.trim()||!date} onClick={analyze} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">최신 추천 갱신</button>
      </div>
    </details>
    {message&&<p role="status" className="text-sm text-slate-700">{message}</p>}
    {result&&selected&&<div className="space-y-3">
      <p className="text-sm font-medium">분류 {result.classified}/500개 · 미분류 {result.unclassified.length}개</p>
      <p className="text-xs text-slate-600">제작 우선순위: 501−순위 점수 합계 기준의 내부 지표. 클릭량·검색량·예약수 또는 공식 국가 순위가 아닙니다. 홍콩·마카오·괌·사이판은 별도 여행 시장으로 집계합니다.</p>
      {result.countries.slice(0,expanded?undefined:5).map((item,index)=><article key={item.country} className="rounded-xl border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{index+1}. {item.country}</h4><span className="text-xs text-slate-600">{item.count}개 · TOP100 {item.top100}개 · 최고 {item.bestRank}위</span></div>
        <p className="mt-2 text-sm">{item.keywords.slice(0,5).map(row=>row.rank+"위 "+row.keyword).join(" · ")}</p>
        <div className="mt-2 flex flex-wrap gap-2">{[...new Set([item.country,...item.regions])].map(region=><button type="button" key={region} onClick={()=>onSelect(item.country,region,makeTravelTrendSeed({source:"naver-top500",sourceUrl:DATALAB_URL,asOf:selected.snapshot.date,country:item.country,region,top100Count:region===item.country?item.top100:undefined,keywords:item.keywords.filter(row=>region===item.country||classifyTravelKeyword(row.keyword)?.regions.includes(region)).slice(0,5).map(row=>row.keyword)}))} className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs text-blue-900">{region} {hasProject(item.country,region)?"프로젝트 열기":"등록"}</button>)}</div>
        <details className="mt-2 text-xs"><summary>전체 집계 키워드 {item.count}개 · {item.score}점</summary><ol className="mt-2 space-y-2">{item.keywords.map(row=><li key={row.rank}>{row.rank}위 {row.keyword}</li>)}</ol></details>
      </article>)}
      {result.countries.length>5&&<button type="button" onClick={()=>setExpanded(value=>!value)} className="text-sm font-medium text-blue-800 underline">{expanded?"상위 5개만 보기":"나머지 "+(result.countries.length-5)+"개 나라 보기"}</button>}
      <details className="text-sm"><summary>미분류 {result.unclassified.length}개 · 직접 분류</summary><p className="my-2 text-xs text-slate-600">국가가 불분명하거나 여러 나라를 포함한 항목은 추정 집계하지 않습니다. 수정은 현재 조회분에만 반영됩니다.</p>
        {result.unclassified.map(row=><div className="my-2 flex flex-wrap items-center gap-2" key={row.rank}><span>{row.rank}위 {row.keyword}</span><input className="min-w-0 w-28 rounded border p-1" placeholder="국가/지역" maxLength={60} value={countryEdits[row.keyword]??""} onChange={e=>setCountryEdits(old=>({...old,[row.keyword]:e.target.value}))}/><button type="button" className="text-blue-800 underline" onClick={()=>assign(row.keyword)}>적용</button></div>)}
      </details>
    </div>}
  </section>;
}
