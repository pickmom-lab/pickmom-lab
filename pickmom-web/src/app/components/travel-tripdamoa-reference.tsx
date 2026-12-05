"use client";
import { useState } from "react";
import { koreaDate } from "../travel-series/datalab-top500";
import { makeTravelTrendSeed, TRIPDAMOA_URL, type TravelTrendSeed } from "../travel-series/travel-trend-seed";
import { parsePastedTravelCities, isRegisteredTravelCity, type PastedTravelCity } from "../travel-series/travel-trend-paste";

export default function TravelTripdamoaReference({registered,onAdd,busy=false}:{registered:readonly {country:string;region:string}[];onAdd:(country:string,region:string,trend:TravelTrendSeed)=>Promise<boolean>;busy?:boolean}) {
  const [raw,setRaw]=useState("");
  const [cities,setCities]=useState<PastedTravelCity[]>([]);
  const [importedOn,setImportedOn]=useState("");
  const [message,setMessage]=useState("");
  const [pending,setPending]=useState("");
  const [showRegistered,setShowRegistered]=useState(false);
  const existing=cities.filter(city=>isRegisteredTravelCity(city,registered));
  const newCities=cities.filter(city=>!isRegisteredTravelCity(city,registered));
  function analyze(value=raw){
    try {
      const parsed=parsePastedTravelCities(value);
      if(!parsed.cities.length)throw Error("인식된 여행지가 없어요. 인기 여행지 TOP 20 목록을 순위와 국가까지 함께 복사해 주세요.");
      setCities(parsed.cities);setImportedOn(koreaDate());setRaw("");
      setMessage(parsed.skipped?parsed.skipped+"개 행은 국가 또는 도시를 확인하지 못해 제외했어요.":"");
    }catch(e){setMessage(e instanceof Error?e.message:"목록을 확인해 주세요.");}
  }
  async function add(city:PastedTravelCity){
    if(pending||busy||isRegisteredTravelCity(city,registered))return;
    setPending(city.region);setMessage("");
    try {
      const seed=makeTravelTrendSeed({source:"tripdamoa",sourceUrl:TRIPDAMOA_URL,asOf:importedOn,dateBasis:"import",country:city.country,region:city.region,keywords:[],popularityRank:city.rank,searchInterest:city.interest});
      const ok=await onAdd(city.country,city.region,seed);
      setMessage(ok?city.region+" 등록 완료 · 자동 글감 조사 시작":"등록을 완료하지 못했어요. 여행지 상태를 확인해 주세요.");
    }catch{setMessage("여행지를 추가할 수 없어요.");}
    finally{setPending("");}
  }
  return <section className="rounded-2xl border border-blue-100 bg-white p-4 md:p-6 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-semibold">이번 주 인기 여행지</h3><a className="text-sm text-blue-800 underline" href={TRIPDAMOA_URL} target="_blank" rel="noreferrer">트립다모아 열기</a></div>
    <p className="text-sm text-slate-600">인기 여행지 목록을 통째로 복사해 붙여넣으면 도시만 추출합니다. 등록된 여행지는 자동 제외하고 신규 여행지만 추가할 수 있어요.</p>
    <textarea aria-label="인기 여행지 목록 붙여넣기" className="w-full rounded-xl border border-slate-200 p-3 text-sm" rows={3} maxLength={100000} value={raw} onChange={e=>setRaw(e.target.value)} onPaste={e=>{const pasted=e.clipboardData.getData("text/plain");if(pasted.trim()){e.preventDefault();setRaw(pasted);analyze(pasted);}}} placeholder="여기에 이번 주 인기 여행지 TOP 20 전체 붙여넣기"/>
    {raw.trim()&&<button type="button" className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white" onClick={()=>analyze()}>여행지 확인</button>}
    {message&&<p role="status" className="text-sm text-slate-700">{message}</p>}
    {cities.length>0&&<>
      <p className="text-xs text-slate-600">붙여넣은 날짜 {importedOn} · 원본 집계일 미확인 · 신규 {newCities.length}곳 · 이미 등록 {existing.length}곳</p>
      <div className="divide-y rounded-xl border border-slate-200">
        {newCities.map(city=><div key={city.country+"/"+city.region} className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div><span className="font-semibold">{city.rank}. {city.region}</span><span className="ml-2 text-xs text-slate-600">{city.country}</span>{city.interest!==undefined&&<p className="text-xs text-slate-500">검색 관심도 {city.interest}</p>}</div>
          <button type="button" disabled={busy||Boolean(pending)} onClick={()=>void add(city)} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending===city.region?"등록 중…":"+ 여행지 추가"}</button>
        </div>)}
        {!newCities.length&&<p className="p-3 text-sm">모든 여행지가 이미 등록되어 있어요.</p>}
      </div>
      {existing.length>0&&<><button type="button" className="text-xs text-slate-600 underline" onClick={()=>setShowRegistered(v=>!v)}>{showRegistered?"숨기기":"이미 등록된 여행지 "+existing.length+"곳 보기"}</button>{showRegistered&&<p className="text-xs text-slate-600">{existing.map(city=>city.region).join(" · ")}</p>}</>}
    </>}
    <p className="text-xs text-slate-500">목록은 화면에서만 사용하고 저장하지 않습니다. 추가한 여행지만 저장하고 검색 수요로 글감을 조사해요. 자동 원본 수집은 아직 연결되지 않았습니다.</p>
  </section>;
}
