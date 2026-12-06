/** A compact, dated discovery hint. Never evidence of the user's own travel or a verified product. */
export type TravelTrendSeed = {
  source: "naver-top500" | "tripdamoa";
  sourceUrl: string;
  asOf: string;
  dateBasis?: "source" | "import";
  country: string;
  region: string;
  keywords: string[];
  popularityRank?: number;
  searchInterest?: number;
  growthPercent?: number;
  top100Count?: number;
};
export const TRIPDAMOA_URL = "https://tripdamoa.co.kr/trending";
export const NAVER_RANK_URL = "https://m.datalab.naver.com/sPopularKeyword.naver";

export function makeTravelTrendSeed(input: TravelTrendSeed): TravelTrendSeed {
  const {source,asOf,country,region}=input;
  if (source!=="naver-top500" && source!=="tripdamoa") throw new Error("지원하지 않는 트렌드 출처입니다.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || !country.trim() || !region.trim()) throw new Error("조사 기준일, 국가, 지역이 필요해요.");
  const valid=(value:number|undefined)=>typeof value==="number"&&Number.isFinite(value)&&value>=0?value:undefined;
  return {
    source, sourceUrl:source==="tripdamoa"?TRIPDAMOA_URL:NAVER_RANK_URL,
    asOf,dateBasis:input.dateBasis==="import"?"import":undefined,country:country.trim().slice(0,60),region:region.trim().slice(0,80),
    keywords:[...new Set(input.keywords.map(word=>word.trim().slice(0,120)).filter(Boolean))].slice(0,5),
    popularityRank:valid(input.popularityRank),searchInterest:valid(input.searchInterest),
    growthPercent:valid(input.growthPercent),top100Count:valid(input.top100Count),
  };
}

export function trendForDestination(seed:TravelTrendSeed|undefined,country:string,region:string):TravelTrendSeed|undefined {
  if (!seed || seed.country!==country || seed.region!==region) return;
  return makeTravelTrendSeed(seed);
}
export function travelTrendBrief(seed?:TravelTrendSeed):string {
  if(!seed)return "";
  return [
    "별도 트렌드 조사 신호(사용자의 방문·구매 경험이 아님): "+seed.source+" "+(seed.dateBasis==="import"?"붙여넣은 날짜(원본 집계일 미확인) ":"출처 기준일 ")+seed.asOf+" "+seed.sourceUrl,
    "국가/지역 "+seed.country+" "+seed.region,
    seed.popularityRank!==undefined?"출처의 순위 "+seed.popularityRank:"",
    seed.searchInterest!==undefined?"오사카=100 상대 검색 관심도 "+seed.searchInterest:"",
    seed.growthPercent!==undefined?"최근 4주 대비 이전 8주 검색 증가율 "+seed.growthPercent+"%":"",
    seed.top100Count!==undefined?"TOP100 포함 검색어 수 "+seed.top100Count:"",
    seed.keywords.length?"탐색할 키워드 후보 "+seed.keywords.join(" / "):"",
    "트렌드 신호는 주제 우선순위에만 활용. 현재 검색 및 공식 자료로 다시 검증하고 가격, 시설, 판매순위 또는 실제 경험으로 단정하지 마세요. 원문·사진·제휴 링크를 복제하지 마세요."
  ].filter(Boolean).join("\n");
}
