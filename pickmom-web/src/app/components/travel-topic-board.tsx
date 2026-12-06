"use client";
import {useState} from "react";
import {boardCounts,boardState,boardStates,boardSorts,filterBoardTopics,monthlySearch,uniqueSearchSignals,searchSignalLabel,hasTopicKeyword,boardKey,type BoardTopic,type BoardState,type BoardSort} from "../travel-series/travel-topic-board";
import type {SearchSignal, ShoppingStatus} from "../travel-series/travel-topic-evidence";

const button="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-40";
const primary="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";
const field="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm";

export function TravelTopicBoard<T extends BoardTopic>({topics,onOpen,onQueue,showRegions=false}:{topics:T[];onOpen:(topic:T)=>void;onQueue:(ids:string[],queued:boolean)=>boolean;showRegions?:boolean}){
 const [state,setState]=useState<BoardState>("전체");
 const [sort,setSort]=useState<BoardSort>("추천 우선");
 const [query,setQuery]=useState("");
 const [region,setRegion]=useState("");
 const [limit,setLimit]=useState(25);
 const [message,setMessage]=useState("");
 const regions=[...new Map(topics.map(t=>[t.owner.id,t.owner])).values()];
 const scoped=region?topics.filter(t=>t.owner.id===region):topics;
 const counts=boardCounts(scoped);
 const rows=filterBoardTopics(topics,state,query,sort,region);
 return <section className="space-y-3" aria-label="글감 진행 상태">
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{boardStates.map(s=><button key={s} type="button" aria-pressed={state===s} className={"rounded-xl border p-3 text-left "+(state===s?"border-blue-700 bg-blue-50":"border-slate-200 bg-white")} onClick={()=>{setState(s);setLimit(25);}}><span className="block text-xs text-slate-600">{s}</span><strong className="mt-1 block text-xl">{counts[s]}<span className="ml-1 text-xs font-normal">편</span></strong></button>)}</div>
  <div className="flex flex-wrap items-center gap-2">
   <input className={field+" w-full sm:flex-1"} aria-label="글감 제목 또는 키워드 검색" placeholder="제목 또는 키워드 검색" value={query} onChange={e=>{setQuery(e.target.value);setLimit(25);}}/>
   {showRegions&&<select aria-label="글감 상태 여행지" className={field} value={region} onChange={e=>{setRegion(e.target.value);setLimit(25);}}><option value="">전체 여행지</option>{regions.map(r=><option key={r.id} value={r.id}>{r.country} · {r.region}</option>)}</select>}
   <select aria-label="글감 상태 정렬" className={field} value={sort} onChange={e=>{setSort(e.target.value as BoardSort);setLimit(25);}}>{boardSorts.map(s=><option key={s}>{s}</option>)}</select>
  </div>
  <p className="text-xs text-slate-600">상세 조사·원고·사진 배치·네이버 임시저장 작업 상태는 아직 연동되지 않았어요. 발행 표시는 사용자가 완료로 표시한 글이며 실제 네이버 발행 확인과 다릅니다.</p>
  {message&&<p role="status" className="text-sm text-blue-900">{message}</p>}
  <p className="text-xs text-slate-600">조건에 맞는 글감 {rows.length}편</p>
  <div className="divide-y rounded-xl border border-slate-200">
   {rows.slice(0,limit).map(t=><article key={t.id} className="space-y-2 p-3">
    <div className="flex flex-wrap gap-2 text-xs text-slate-600"><span className="font-medium text-blue-900">{boardState(t)}</span><span>{t.owner.region} · {t.kind}</span></div>
    <h4 className="text-sm font-semibold break-words">{t.title}</h4>
    {t.keyword&&<p className="text-xs text-slate-600 break-words">키워드: {t.keyword}</p>}
    <p className="text-xs text-slate-600">{t.review?.seriesReviewed&&t.review.demand==="observed"?"검색 근거·시리즈 검수 통과":t.review?.seriesReviewed?"출처 기반 추가 조사":t.review?"이전 검수 · 시리즈 재검수 필요":"검색 적합성 추가 확인"}{monthlySearch(t.search)!==undefined?" · 월간 검색 "+monthlySearch(t.search)?.toLocaleString("ko-KR"):t.search ? " · " + searchSignalLabel(t.search) : ""}</p>
    <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>onOpen(t)}>글감 상세</button>{boardState(t)!=="발행 표시"&&<button type="button" className={boardState(t)==="작성 대기"?button:primary} onClick={()=>{const queued=boardState(t)!=="작성 대기";setMessage(onQueue([t.id],queued)?queued?"작성 대기에 추가했어요.":"작성 대기에서 뺐어요.":"저장 실패. 다시 시도해 주세요.");}}>{boardState(t)==="작성 대기"?"대기에서 빼기":"작성 대기에 추가"}</button>}</div>
   </article>)}
   {!rows.length&&<p className="p-4 text-sm text-slate-600">조건에 맞는 글감이 없어요.</p>}
  </div>
  {rows.length>limit&&<button type="button" className={button+" w-full"} onClick={()=>setLimit(n=>n+25)}>글감 더 보기 ({rows.length-limit}편)</button>}
 </section>;
}

export function TravelKeywordExplorer({signals,shoppingStatus,topics,onAdd,onRefresh,researching,canRefresh}:{signals:SearchSignal[];shoppingStatus?:ShoppingStatus;topics:BoardTopic[];onAdd:(signal:SearchSignal)=>string|undefined;onRefresh:()=>void;researching?:boolean;canRefresh:boolean}){
 const [query,setQuery]=useState("");
 const [provider,setProvider]=useState("all");
 const [limit,setLimit]=useState(15);
 const [message,setMessage]=useState("");
 const unique=uniqueSearchSignals(signals);
 const sourceSignals = provider === "all" ? unique : uniqueSearchSignals(signals.filter(signal => {
  if (provider === "inbound") return signal.market === "inbound";
  return signal.provider === provider && !signal.market;
 }));
 const rows = sourceSignals.filter(signal => boardKey(signal.keyword).includes(boardKey(query)));
 const shoppingMessage = shoppingStatus === "not-configured" ? "네이버 쇼핑인사이트 연결 또는 여행 카테고리 설정이 필요해요."
   : shoppingStatus === "unavailable" ? "네이버 쇼핑인사이트 응답을 받지 못했어요."
   : shoppingStatus === "empty" ? "이번 조회에서 확인된 네이버 쇼핑 클릭 신호가 없어요." : "";
 return <section aria-label="연관 키워드 탐색" className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">실제 연관 키워드 {unique.length}개</h3><button type="button" className={button} disabled={!canRefresh||researching} onClick={onRefresh}>{researching?"조사 중…":"키워드·글감 다시 조사"}</button></div>
  <p className="text-xs text-slate-600">Google은 여행 검색 제안, 네이버 쇼핑은 클릭이 확인된 키워드를 보여줘요. 월간 검색량은 네이버 검색광고 수치가 있는 경우에만 표시해요.</p>
  <div className="flex flex-wrap gap-2"><input className={field+" w-full sm:flex-1"} aria-label="연관 키워드 검색" placeholder="키워드 검색" value={query} onChange={e=>{setQuery(e.target.value);setLimit(15);}}/><select aria-label="키워드 출처" className={field} value={provider} onChange={e=>{setProvider(e.target.value);setLimit(15);}}><option value="all">전체 출처</option><option value="naver">네이버 검색광고</option><option value="google">Google 여행 검색 제안</option><option value="inbound">Google 영어권 방한</option><option value="naver-shopping">네이버 쇼핑인사이트</option></select></div>
  {message&&<p role="status" className="text-sm text-blue-900">{message}</p>}
  {shoppingMessage&&(provider==="all"||provider==="naver-shopping")&&<p className="text-xs text-slate-600">{shoppingMessage}</p>}
  <div className="divide-y">{rows.slice(0,limit).map(s=>{
   const added=hasTopicKeyword(topics,s.keyword),count=monthlySearch(s);
   return <div key={boardKey(s.keyword)} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{s.keyword}</p><p className="text-xs text-slate-600">{searchSignalLabel(s)} · {count!==undefined?"월간 "+count.toLocaleString("ko-KR")+"회":s.provider==="naver-shopping"?"최근 약 4주":s.provider==="naver"?"정확한 합계 미확인":"검색량 미확인"}</p></div><button className={button+" shrink-0"} type="button" disabled={added} onClick={()=>{const error=onAdd(s);setMessage(error??"조사 후보로 추가했어요.");}}>{added?"등록됨":"+ 글감 추가"}</button></div>;
  })}{!rows.length&&<p className="py-2 text-sm text-slate-600">표시할 검색어가 없어요. 검색 API 연결 또는 검색 조건을 확인해 주세요.</p>}</div>
  {rows.length>limit&&<button type="button" className={button+" w-full"} onClick={()=>setLimit(n=>n+25)}>키워드 더 보기 ({rows.length-limit}개)</button>}
 </section>;
}
