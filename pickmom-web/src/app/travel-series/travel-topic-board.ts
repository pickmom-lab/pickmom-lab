import type { SearchSignal } from "./travel-topic-evidence";
import type { TopicReview } from "./travel-discovery-quality";
export type BoardTopic={id:string;title:string;keyword?:string;kind:string;status:string;search?:SearchSignal;review?:TopicReview;owner:{id:string;region:string;country:string}};
export const boardStates=["전체","추천 글감","조사 후보","작성 대기","발행 표시"] as const;
export type BoardState=typeof boardStates[number];
export const boardSorts=["추천 우선","검색량 순","제목 순"] as const;
export type BoardSort=typeof boardSorts[number];
export const boardKey=(v:string)=>v.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
export function searchSignalLabel(signal: SearchSignal) {
  if (signal.provider === "naver-shopping") return "네이버 쇼핑 클릭 신호";
  if (signal.provider === "naver") return "네이버 검색광고 연관검색어";
  return signal.market === "inbound" ? "Google 영어권 방한 검색 제안" : "Google 여행 검색 제안";
}
export function monthlySearch(signal?:SearchSignal){
  const count=(n:unknown)=>typeof n==="number"&&Number.isFinite(n)&&n>=0?n:typeof n==="string"&&/^\d+$/.test(n)?Number(n):undefined;
  if(signal?.provider!=="naver")return undefined;
  const pc=count(signal.pc),mobile=count(signal.mobile);
  return pc!==undefined&&mobile!==undefined?pc+mobile:undefined;
}
export function boardState(topic:BoardTopic):Exclude<BoardState,"전체">{
  if(topic.status==="발행 완료")return "발행 표시";
  if(topic.status==="작성 예정"||topic.status==="작성 시작")return "작성 대기";
  return topic.review?.version===1&&topic.review.demand==="observed"&&topic.review.seriesReviewed===true&&Boolean(topic.review.articleKey?.trim())?"추천 글감":"조사 후보";
}
export function uniqueBoardTopics<T extends BoardTopic>(topics:readonly T[]):T[]{
  return [...new Map(topics.map(t=>[t.id,t])).values()];
}
export function boardCounts(topics:readonly BoardTopic[]){
  const unique=uniqueBoardTopics(topics);
  return {전체:unique.length,"추천 글감":unique.filter(t=>boardState(t)==="추천 글감").length,"조사 후보":unique.filter(t=>boardState(t)==="조사 후보").length,"작성 대기":unique.filter(t=>boardState(t)==="작성 대기").length,"발행 표시":unique.filter(t=>boardState(t)==="발행 표시").length};
}
export function filterBoardTopics<T extends BoardTopic>(topics:readonly T[],state:BoardState,query:string,sort:BoardSort,projectId=""):T[]{
  const q=boardKey(query);
  return uniqueBoardTopics(topics).filter(t=>(!projectId||t.owner.id===projectId)&&(state==="전체"||boardState(t)===state)&&(!q||boardKey([t.title,t.keyword,t.owner.region,t.owner.country].join(" ")).includes(q))).sort((a,b)=>{
    if(sort==="제목 순")return a.title.localeCompare(b.title,"ko");
    if(sort==="검색량 순")return (monthlySearch(b.search)??-1)-(monthlySearch(a.search)??-1);
    const score=(t:T)=>boardState(t)==="추천 글감"?3:boardState(t)==="작성 대기"?2:boardState(t)==="조사 후보"?1:0;
    return score(b)-score(a)||(a.review?.editorialRank??999)-(b.review?.editorialRank??999)||(monthlySearch(b.search)??-1)-(monthlySearch(a.search)??-1);
  });
}
export const primaryRecommendationLimit=8;
export function primaryRecommendations<T extends BoardTopic>(topics:readonly T[]):T[]{
  const ranked=uniqueBoardTopics(topics).filter(t=>boardState(t)==="추천 글감").sort((a,b)=>(a.review?.editorialRank??999)-(b.review?.editorialRank??999)||(monthlySearch(b.search)??-1)-(monthlySearch(a.search)??-1));
  const used=new Set(topics.filter(t=>boardState(t)==="작성 대기"||boardState(t)==="발행 표시").flatMap(t=>t.review?.articleKey?[t.owner.id+"/"+boardKey(t.review.articleKey)]:[]));
  return ranked.filter(t=>{const article=t.owner.id+"/"+boardKey(t.review!.articleKey!);if(used.has(article))return false;used.add(article);return true;}).slice(0,primaryRecommendationLimit);
}
export function uniqueSearchSignals(signals:readonly SearchSignal[]){
  const seen=new Map<string,SearchSignal>();
  for(const s of signals){
    const k=boardKey(s.keyword);if(!k)continue;
    const old=seen.get(k);
    if(!old||(s.provider==="naver"&&old.provider!=="naver")||monthlySearch(s)!==undefined&&monthlySearch(old)===undefined)seen.set(k,s);
  }
  return [...seen.values()].sort((a,b)=>(monthlySearch(b)??-1)-(monthlySearch(a)??-1));
}
export function hasTopicKeyword(topics:readonly Pick<BoardTopic,"title"|"keyword">[],keyword:string){
  const k=boardKey(keyword);
  return !!k&&topics.some(t=>boardKey(t.keyword??"")===k||boardKey(t.title)===k);
}
