import type { Trip } from "./travel-plan";
import type { TopicReview } from "./travel-discovery-quality";

type Candidate = { id: string; title: string; keyword?: string; note?: string; search?: { keyword: string; provider: string; pc?: string | number; mobile?: string | number }; evidence?: readonly { url: string }[]; review?: TopicReview };
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function travelResearchContext(trip: Trip) {
  return JSON.stringify([trip.region.trim(), trip.hotel.trim(), trip.season.trim(), [...trip.travelers].sort(), trip.details.trim(), trip.routeOrigin?.trim() ?? "", trip.itinerary ?? [], trip.trend ?? null]);
}

/** Short deterministic fingerprint: not a security or identity hash. */
export function travelTopicContextKey(trip:Trip){
  const value=travelResearchContext(trip);
  let a=2166136261,b=5381;
  for(let i=0;i<value.length;i++){const n=value.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b,33)^n;}
  return (a>>>0).toString(16)+"-"+(b>>>0).toString(16);
}

/** Applies to newly generated recommendations, never to manually approved or published work. */
export function matchesTravelAudience(trip: Trip, topic: Candidate) {
  const people = trip.travelers;
  if (!people.length) return true;
  const text = topic.title + " " + (topic.keyword ?? "") + " " + (topic.note ?? "");
  if (people.length === 1 && people[0] === "커플") {
    if (/가족|아동|어린이|아이\s*(?:랑|와|동반|조식|요금|나이|휴식)|키즈|유모차|보호자\s*동반|부모님|대가족|성인\s*[3-9]\s*명|[3-9]\s*인\s*(?:객실|투숙|숙소)/.test(text)) return false;
  }
  if (people.length === 1 && people[0] === "성인 3인 이상") {
    if (/4인\s*가족|아동\s*(?:조식|요금|나이)|아이\s*(?:랑|와|동반)|키즈|유모차|커플/.test(text)) return false;
  }
  if (people.length === 1 && people[0] === "아이랑") {
    if (/커플|대가족|성인\s*[3-9]\s*명\s*(?:객실|예약)|[6-9]\s*인\s*가족/.test(text)) return false;
  }
  if (people.length === 1 && people[0] === "대가족") {
    if (/커플|4인\s*가족|성인\s*2명\s*[·,＋+]?\s*(?:아동|아이)\s*2명/.test(text)) return false;
  }
  if (people.length === 1 && people[0] === "부모님이랑" && /커플|4인\s*가족/.test(text)) return false;
  return true;
}

export function travelTopicEvidenceLevel(topic: Candidate) {
  const matched = Boolean(topic.search && normalize(topic.search.keyword) === normalize(topic.keyword ?? topic.title));
  const source = Boolean(topic.evidence?.some(item => /^https?:\/\//i.test(item.url)));
  return matched && source ? 3 : matched ? 2 : source ? 1 : 0;
}

/** Only complete numeric Naver counts are comparable. A "<10" value is not an exact count. */
export function measuredMonthlyDemand(topic: Candidate): number | undefined {
  const signal=topic.search;
  if(!signal || signal.provider!=="naver" || normalize(signal.keyword)!==normalize(topic.keyword??topic.title))return;
  const count=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:typeof v==="string"&&/^\d+$/.test(v)?Number(v):undefined;
  const pc=count(signal.pc),mobile=count(signal.mobile);
  return pc!==undefined&&mobile!==undefined?pc+mobile:undefined;
}

/** Exact duplicate control and evidence-first sorting; no fabricated quota fill. */
export function selectTravelTopicCandidates<T extends Candidate>(trip: Trip, candidates: readonly T[], protectedTopics: readonly Candidate[] = []): T[] {
  const used = new Set(protectedTopics.flatMap(topic => [topic.id, normalize(topic.title), normalize(topic.keyword ?? topic.title), topic.review?.decisionKey ? "decision:"+normalize(topic.review.decisionKey) : "", topic.review?.articleKey ? "article:"+normalize(topic.review.articleKey) : ""]));
  const contextKey=travelTopicContextKey(trip);
  const eligible = candidates.filter(topic => matchesTravelAudience(trip, topic) && (!topic.id.startsWith("evidence-web-") || topic.review?.version===1) && (!topic.review?.contextKey||topic.review.contextKey===contextKey));
  const reviewRank=(topic:Candidate)=>topic.review?.seriesReviewed===true?(topic.review.demand==="observed"?4:3):topic.review?.version===1?1:0;
  const ranked = [...eligible].sort((a, b) => reviewRank(b)-reviewRank(a) || (a.review?.editorialRank??999)-(b.review?.editorialRank??999) || travelTopicEvidenceLevel(b) - travelTopicEvidenceLevel(a) || (measuredMonthlyDemand(b) ?? -1) - (measuredMonthlyDemand(a) ?? -1));
  return ranked.filter(topic => {
    const keys = [topic.id, normalize(topic.title), normalize(topic.keyword ?? topic.title), topic.review?.decisionKey ? "decision:"+normalize(topic.review.decisionKey) : "", topic.review?.articleKey&&topic.review.seriesReviewed ? "article:"+normalize(topic.review.articleKey) : ""].filter(Boolean);
    if (!keys.length || !normalize(topic.title) || keys.some(key => used.has(key))) return false;
    keys.forEach(key => used.add(key));
    return true;
  });
}
