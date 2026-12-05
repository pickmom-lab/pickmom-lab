/** A user-imported snapshot of the exact overseas-travel ranking, not search volume. */
export type RankRow = { rank: number; keyword: string };
export type RankSnapshot = { category: "해외여행"; date: string; source: string; rows: RankRow[] };
export const DATALAB_URL = "https://m.datalab.naver.com/sPopularKeyword.naver";
const normalized = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function parseTop500(text: string): RankRow[] {
  const rows: RankRow[] = [];
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  for (let i=0; i<lines.length; i++) {
    const line = lines[i];
    const row = line.match(/^"?(\d{1,3})(?:위|[.)])?"?\s*(?:[,\t]|\s+)\s*(.+)$/);
    if (row) {
      rows.push({ rank:Number(row[1]), keyword:row[2].replace(/^"|"$/g,"").trim() });
    } else if (/^\d{1,3}(?:위)?$/.test(line) && lines[i+1] && !/^\d{1,3}(?:위)?$/.test(lines[i+1])) {
      rows.push({rank:parseInt(line,10),keyword:lines[++i]});
    } else if (!/^(?:순위|rank)(?:[,\t\s]+(?:검색어|키워드|keyword))?$/i.test(line) && line !== "검색어" && line !== "키워드") {
      throw new Error("순위와 검색어가 아닌 행이 있습니다: " + line.slice(0,60));
    }
  }
  const sorted = rows.sort((a,b)=>a.rank-b.rank);
  if (sorted.length !== 500 || sorted.some((row,index)=>row.rank !== index+1 || !normalized(row.keyword))) {
    throw new Error("해외여행 1~500위가 각각 한 번씩 있어야 합니다. 현재 " + rows.length + "행입니다.");
  }
  if (new Set(sorted.map(row=>normalized(row.keyword))).size !== 500) throw new Error("중복 검색어가 있습니다. 원본 목록을 다시 확인해 주세요.");
  return sorted;
}

type Market = { country: string; aliases: string[]; regions: Record<string,string[]> };
// Conservative, versioned dictionary. Ambiguous or multi-market rows remain unassigned.
export const MARKET_DICTIONARY_VERSION = 1;
const markets: Market[] = [
  {country:"일본",aliases:["일본","japan"],regions:{"대마도":["대마도","쓰시마"],"후쿠오카":["후쿠오카","하카타","다자이후"],"유후인":["유후인"],"벳푸":["벳푸"],"오사카":["오사카","간사이","난바","라피트","하루카","유니버설스튜디오재팬","usj"],"도쿄":["도쿄","나리타","하네다","도쿄디즈니","후지산"],"삿포로":["삿포로","홋카이도","북해도"],"오키나와":["오키나와","나하"],"교토":["교토"],"나고야":["나고야"],"나가사키":["나가사키"],"구마모토":["구마모토"],"가고시마":["가고시마"],"미야자키":["미야자키"],"시즈오카":["시즈오카"]}},
  {country:"베트남",aliases:["베트남","vietnam"],regions:{"나트랑":["나트랑","냐짱","깜란","캄란"],"푸꾸옥":["푸꾸옥","푸꿕","phuquoc"],"다낭":["다낭","호이안","바나힐"],"하노이":["하노이","하롱베이","닌빈","사파"],"호찌민":["호치민","호찌민"],"달랏":["달랏"]}},
  {country:"필리핀",aliases:["필리핀"],regions:{"세부":["세부","막탄","오슬롭","모알보알"],"보홀":["보홀","팡라오"],"보라카이":["보라카이"],"마닐라":["마닐라"],"클락":["클락"]}},
  {country:"말레이시아",aliases:["말레이시아"],regions:{"코타키나발루":["코타키나발루","코타키나바루"],"쿠알라룸푸르":["쿠알라룸푸르"],"조호르바루":["조호르바루"],"랑카위":["랑카위"],"페낭":["페낭"]}},
  {country:"태국",aliases:["태국"],regions:{"방콕":["방콕"],"파타야":["파타야"],"푸켓":["푸켓","푸껫"],"치앙마이":["치앙마이"],"코사무이":["코사무이"],"끄라비":["끄라비"]}},
  {country:"대만",aliases:["대만","타이완"],regions:{"타이베이":["타이베이","타이페이","지우펀","예스진지","스펀"],"가오슝":["가오슝"],"타이중":["타이중"]}},
  {country:"홍콩",aliases:["홍콩"],regions:{}},{country:"마카오",aliases:["마카오"],regions:{}},
  {country:"싱가포르",aliases:["싱가포르"],regions:{}},{country:"괌",aliases:["괌"],regions:{}},{country:"사이판",aliases:["사이판"],regions:{}},
  {country:"인도네시아",aliases:["인도네시아"],regions:{"발리":["발리","우붓","누사두아"],"자카르타":["자카르타"]}},
  {country:"중국",aliases:["중국"],regions:{"상하이":["상하이","상해여행","상해디즈니"],"베이징":["베이징","북경"],"칭다오":["칭다오","청도여행"],"장가계":["장가계"],"청두":["청두","성도여행"],"하이난":["하이난","싼야"],"백두산":["백두산"],"구채구":["구채구"]}},
  {country:"호주",aliases:["호주","오스트레일리아"],regions:{"시드니":["시드니"],"멜버른":["멜버른"],"골드코스트":["골드코스트"],"브리즈번":["브리즈번"],"퍼스":["퍼스"]}},
  {country:"뉴질랜드",aliases:["뉴질랜드"],regions:{"오클랜드":["오클랜드"],"퀸스타운":["퀸스타운"]}},
  {country:"미국",aliases:["미국"],regions:{"하와이":["하와이","와이키키","호놀룰루","힐로"],"뉴욕":["뉴욕"],"로스앤젤레스":["로스앤젤레스","엘에이"],"샌프란시스코":["샌프란시스코"],"라스베이거스":["라스베이거스","라스베가스"]}},
  {country:"캐나다",aliases:["캐나다"],regions:{"밴쿠버":["밴쿠버"],"토론토":["토론토"],"퀘벡":["퀘벡"]}},
  {country:"프랑스",aliases:["프랑스"],regions:{"파리":["파리","몽생미셸"],"니스":["니스"]}},
  {country:"스페인",aliases:["스페인"],regions:{"바르셀로나":["바르셀로나","가우디"],"마요르카":["마요르카"],"마드리드":["마드리드"]}},
  {country:"이탈리아",aliases:["이탈리아"],regions:{"로마":["로마"],"밀라노":["밀라노"],"피렌체":["피렌체"],"베네치아":["베네치아","베니스"]}},
  {country:"영국",aliases:["영국"],regions:{"런던":["런던"],"에든버러":["에든버러"]}},
  {country:"스위스",aliases:["스위스"],regions:{"인터라켄":["인터라켄","융프라우"],"취리히":["취리히"]}},
  {country:"독일",aliases:["독일"],regions:{"뮌헨":["뮌헨"],"베를린":["베를린"]}},
  {country:"체코",aliases:["체코"],regions:{"프라하":["프라하"]}},
  {country:"튀르키예",aliases:["튀르키예","터키"],regions:{"이스탄불":["이스탄불"],"카파도키아":["카파도키아"]}},
  {country:"아랍에미리트",aliases:["아랍에미리트"],regions:{"두바이":["두바이"],"아부다비":["아부다비"]}},
  {country:"몰디브",aliases:["몰디브"],regions:{}},{country:"몽골",aliases:["몽골"],regions:{"울란바토르":["울란바토르"]}},
  {country:"캄보디아",aliases:["캄보디아"],regions:{"시엠립":["시엠립","앙코르와트"]}},
  {country:"라오스",aliases:["라오스"],regions:{"비엔티안":["비엔티안"],"루앙프라방":["루앙프라방"]}},
  {country:"인도",aliases:["인도여행","인도패키지"],regions:{"델리":["뉴델리"],"아그라":["타지마할"]}},
  {country:"이집트",aliases:["이집트"],regions:{"카이로":["카이로"]}},
  {country:"포르투갈",aliases:["포르투갈"],regions:{"리스본":["리스본"],"포르투":["포르투"]}},
  {country:"오스트리아",aliases:["오스트리아"],regions:{"비엔나":["비엔나"],"잘츠부르크":["잘츠부르크"]}},
  {country:"그리스",aliases:["그리스"],regions:{"산토리니":["산토리니"],"아테네":["아테네"]}},
];

export function classifyTravelKeyword(keyword: string) {
  const key = normalized(keyword).replace(/세부(?:사항|내역|정보|일정표)/g, "");
  // Generic ticket/brand terms and multi-country routes are not assigned by guessing.
  const hits = markets.flatMap(market => {
    const regions = Object.entries(market.regions).filter(([,aliases])=>aliases.some(alias=>key.includes(normalized(alias)))).map(([region])=>region);
    return regions.length || market.aliases.some(alias=>key.includes(normalized(alias))) ? [{country:market.country,regions}] : [];
  });
  return hits.length===1 ? hits[0] : undefined;
}

export type CountryResult = { country:string; count:number; top100:number; bestRank:number; score:number; regions:string[]; keywords:RankRow[] };
export function rankTravelMarkets(rows: RankRow[], overrides: Record<string,string> = {}) {
  const groups = new Map<string,CountryResult>();
  const unclassified: RankRow[] = [];
  for (const row of rows) {
    const automatic = classifyTravelKeyword(row.keyword);
    const override = overrides[row.keyword];
    const match = override ? {country:override,regions:automatic?.country===override?automatic.regions:[]} : automatic;
    if (!match) {unclassified.push(row); continue;}
    const group = groups.get(match.country) ?? {country:match.country,count:0,top100:0,bestRank:500,score:0,regions:[],keywords:[]};
    group.count++; group.top100+=Number(row.rank<=100); group.bestRank=Math.min(group.bestRank,row.rank);
    group.score+=501-row.rank;
    group.regions=[...new Set([...group.regions,...match.regions])];
    group.keywords.push(row);
    groups.set(match.country,group);
  }
  const countries=[...groups.values()].sort((a,b)=>b.score-a.score||b.top100-a.top100||a.bestRank-b.bestRank||a.country.localeCompare(b.country,"ko"));
  return {countries,unclassified,classified:rows.length-unclassified.length};
}
