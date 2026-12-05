"use client";
import { useState } from "react";
import { koreaDate, validRankDate } from "../travel-series/datalab-top500";
import { makeTravelTrendSeed, TRIPDAMOA_URL, type TravelTrendSeed } from "../travel-series/travel-trend-seed";

export default function TravelTripdamoaReference({onSelect}:{onSelect:(country:string,region:string,trend?:TravelTrendSeed)=>void}) {
  const [date,setDate]=useState("");
  const [country,setCountry]=useState("");
  const [region,setRegion]=useState("");
  const [rank,setRank]=useState("");
  const [interest,setInterest]=useState("");
  const [growth,setGrowth]=useState("");
  const [keywords,setKeywords]=useState("");
  const [error,setError]=useState("");
  function select() {
    try {
      if(!validRankDate(date)||date>koreaDate())throw new Error("출처에 표시된 조사 기준일을 입력해 주세요.");
      const number=(value:string)=>value.trim()?Number(value):undefined;
      const popularityRank=number(rank),searchInterest=number(interest),growthPercent=number(growth);
      for(const value of [popularityRank,searchInterest,growthPercent])if(value!==undefined&&(!Number.isFinite(value)||value<0))throw new Error("수치를 확인해 주세요.");
      if(popularityRank!==undefined&&(!Number.isInteger(popularityRank)||popularityRank<1||popularityRank>20))throw new Error("인기 순위는 1~20위입니다.");
      if(popularityRank===undefined&&searchInterest===undefined&&growthPercent===undefined&&!keywords.trim())throw new Error("확인한 트렌드 신호를 한 개 이상 입력해 주세요.");
      const trend=makeTravelTrendSeed({source:"tripdamoa",sourceUrl:TRIPDAMOA_URL,asOf:date,country,region,keywords:keywords.split(/[,\n]+/),popularityRank,searchInterest,growthPercent});
      onSelect(trend.country,trend.region,trend);
      setError("");
    }catch(e){setError(e instanceof Error?e.message:"입력값을 확인해 주세요.");}
  }
  const field="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm";
  return <details className="rounded-xl border border-blue-100 bg-white p-4">
    <summary className="cursor-pointer text-sm font-semibold">급상승 여행지 · 트립다모아 참고</summary>
    <p className="mt-3 text-xs text-slate-600">트렌드 페이지에서 확인한 관심 여행지만 기획 근거로 전달합니다. 자동 수집은 데이터 제공·사용 허락 확인 전에는 연결하지 않습니다. 전체 순위·상품 사진·제휴 링크를 복제하지 않습니다.</p>
    <a className="mt-2 inline-block text-sm text-blue-800 underline" href={TRIPDAMOA_URL} target="_blank" rel="noreferrer">트립다모아 최신 순위 확인</a>
    <div className="mt-3 grid gap-2 sm:grid-cols-3">
      <label className="text-xs">조사 기준일<input type="date" className={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
      <label className="text-xs">국가·여행 시장<input className={field} maxLength={60} value={country} onChange={e=>setCountry(e.target.value)} placeholder="예: 일본"/></label>
      <label className="text-xs">도시·지역<input className={field} maxLength={80} value={region} onChange={e=>setRegion(e.target.value)} placeholder="예: 후쿠오카"/></label>
      <label className="text-xs">인기 순위 (선택)<input className={field} type="number" min={1} max={20} value={rank} onChange={e=>setRank(e.target.value)}/></label>
      <label className="text-xs">검색 관심도 (오사카=100)<input className={field} type="number" min={0} value={interest} onChange={e=>setInterest(e.target.value)}/></label>
      <label className="text-xs">검색 증가율 (%)<input className={field} type="number" min={0} value={growth} onChange={e=>setGrowth(e.target.value)}/></label>
    </div>
    <label className="mt-2 block text-xs">직접 확인할 글감 키워드 (선택, 최대 5개)<textarea className={field} rows={2} maxLength={600} value={keywords} onChange={e=>setKeywords(e.target.value)} placeholder="유후인 버스투어, 온천, 골프"/></label>
    <button type="button" className="mt-2 rounded-lg bg-blue-700 px-3 py-2 text-sm text-white" onClick={select}>이 여행지 기획하기</button>
    {error&&<p role="status" className="mt-2 text-xs text-rose-700">{error}</p>}
  </details>;
}
