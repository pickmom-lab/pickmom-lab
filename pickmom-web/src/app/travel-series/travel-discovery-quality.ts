import type { Trip } from "./travel-plan";
import type { SearchSignal } from "./travel-topic-evidence";

export type BlogSample = { id:string; query:string; rank:number; title:string; url:string; postDate:string; benchmarkAuthor?:string };
export type BlogDiscovery = { query:string; checkedAt?:string; benchmarkAuthor?:string; status:"ok"|"empty"|"unavailable"; samples:BlogSample[] };
export type TopicReview = { version:1; reason:string; decisionKey:string; blogSampleIds:string[]; blogEvidence?:BlogSample[]; contextKey?:string; editorialRank?:number; articleKey?:string; seriesReviewed?:boolean; demand:"observed"|"research" };
const key=(v:string)=>v.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const audiences:Record<string,string>={"아이랑":"아이와 여행","커플":"커플 여행","대가족":"대가족 여행","부모님이랑":"부모님과 여행","성인 3인 이상":"성인 3인 여행"};
const amount=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:typeof v==="string"&&/^\d+$/.test(v)?Number(v):undefined;
export function exactDemand(signal:SearchSignal){
  const pc=amount(signal.pc),mobile=amount(signal.mobile);
  return signal.provider==="naver"&&pc!==undefined&&mobile!==undefined?pc+mobile:-1;
}
export const benchmarkAuthors=["foxyland96","mojji486_","hyoyeol"] as const;
export function benchmarkAuthorFromUrl(value:string){
  try{
    const u=new URL(value);
    if(!["blog.naver.com","m.blog.naver.com"].includes(u.hostname.toLowerCase())||!["https:","http:"].includes(u.protocol)||u.username||u.password)return "";
    const author=(u.searchParams.get("blogId")??u.pathname.split("/")[1]??"").toLowerCase();
    return benchmarkAuthors.some(id=>id===author)?author:"";
  }catch{return "";}
}
export function selectBenchmarkAuthors(counts:readonly number[]|undefined){
  return benchmarkAuthors.map((author,i)=>({author,count:counts?.[i]??0})).filter(item=>item.count>0).sort((a,b)=>b.count-a.count).slice(0,2).map(item=>item.author);
}
export function benchmarkQueries(region:string,counts:readonly number[]|undefined){
  return selectBenchmarkAuthors(counts).map(author=>({author,query:[region.trim(),"여행",author].join(" ")}));
}
const travelIntent=/여행|관광|가볼만|추천|호텔|리조트|숙소|객실|풀빌라|조식|수영장|항공|비행|공항|직항|입국|비자|eta|esta|날씨|기온|옷차림|우기|건기|시차|환율|환전|경비|비용|물가|가격|일정|코스|패키지|에어텔|자유여행|투어|입장|예약|렌터카|렌트카|교통|셔틀|픽업|샌딩|맛집|카페|쇼핑|기념품|축제|행사|스노클|골프|마사지|스파|워터파크|크루즈|트레킹|하이킹|해변|휴양|섬이동|준비물|유심|이심|esim|로밍|결제|숙박|여권|체험|신혼|허니문|가족여행|여행자보험|기념일|지도|오페라하우스|국립공원|전망대|박물관|미술관|동물원|수족관|사원|성당|궁전|케이블카|폭포|등산|해수욕장|야시장|마트|비치|와이너리|돌핀|스노쿨/i;
const nonTravel=/워홀|워킹홀리데이|유학|이민|부동산|주식|채용|취업|국기|연예인|배우|디시|광고|경기결과|국가대표|연봉|올림픽야구|영화배우|드라마출연|연예뉴스|프로필/i;
export function relevantTravelSignals(trip:Trip,signals:SearchSignal[],samples:BlogSample[]=[],publicSubjects:string[]=[]){
  const region=key(trip.region),hotel=key(trip.hotel);
  const subjects=publicSubjects.map(key).filter(s=>s.length>=2);
  const titles=samples.filter(s=>region&&key(s.title).includes(region)||hotel&&key(s.title).includes(hotel)).map(s=>key(s.title));
  return signals.filter(s=>{
    if (s.market === "inbound") return Boolean(s.keyword.trim());
    const value=key(s.keyword);
    if(!value||!((region&&value.includes(region))||(hotel&&value.includes(hotel))))return false;
    const rest=region?value.replace(region,""):value;
    if(rest.length<2)return false;
    const explicit=subjects.some(subject=>rest.includes(subject));
    if(nonTravel.test(rest)&&!explicit)return false;
    return s.provider==="naver-shopping"||explicit||travelIntent.test(rest)||titles.some(title=>title.includes(rest));
  });
}
export function buildBlogDiscoveryQueries(trip:Trip, signals:SearchSignal[], publicSubjects:string[]=[]):string[]{
  const region=trip.region.trim().slice(0,60);
  if(!region)return [];
  const hotel=trip.hotel.trim().slice(0,100);
  const ranked=relevantTravelSignals(trip,signals.filter(signal=>!signal.market&&signal.provider!=="naver-shopping"),[],publicSubjects).sort((a,b)=>exactDemand(b)-exactDemand(a));
  // Never transmit a raw free-form personal note to the blog-search API.
  // The full note remains the web-research context; only public search terms are used here.
  const focused=publicSubjects.map(s=>s.trim().slice(0,40)).filter(Boolean);
  const noteTokens=trip.details.normalize("NFKC").match(/[\p{L}\p{N}]{2,}/gu)??[];
  const relevant=ranked.find(s=>noteTokens.some(token=>key(token).length>=2&&key(s.keyword).replace(key(region),"").includes(key(token))));
  const audience=trip.travelers.map(member=>audiences[member]).filter(Boolean).join(" ");
  const basis=region+" 여행";
  const scoped=[region,hotel||"",audience,trip.season.trim()].filter(Boolean).join(" ");
  const queries=[basis,scoped!==region?scoped:"",focused.length?[region,focused[0],audience].filter(Boolean).join(" "):relevant?.keyword??"",region+" 여행 코스",...ranked.map(s=>s.keyword)];
  const seen=new Set<string>();
  return queries.map(q=>q.trim().slice(0,150)).filter(q=>{
    const normalized=key(q);
    if(!normalized||seen.has(normalized))return false;
    seen.add(normalized);return true;
  }).slice(0,4);
}

function safeUrl(value:unknown){
  if(typeof value!=="string"||value.length>600)return "";
  try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password?u.href:"";}catch{return "";}
}
export function normalizeBlogDiscovery(query:string,index:number,raw:unknown,benchmark?:{author?:string;region:string;aliases?:readonly string[];hotel?:string}):BlogDiscovery {
  const base={query:query.trim().slice(0,150),checkedAt:new Date().toISOString(),benchmarkAuthor:benchmark?.author,samples:[] as BlogSample[]};
  if(!raw||typeof raw!=="object"||!("items" in raw)||!Array.isArray(raw.items))return {...base,status:"unavailable"};
  const seen=new Set<string>();
  const samples=raw.items.slice(0,5).flatMap((item,i)=>{
    if(!item||typeof item.title!=="string")return [];
    const title=item.title.replace(/<[^>]*>/g,"").trim().slice(0,180),url=safeUrl(item.link);
    if(!title||!url||seen.has(url))return [];
    if(benchmark){
      if(benchmark.author&&benchmarkAuthorFromUrl(url)!==benchmark.author)return [];
      const names=[benchmark.region,...(benchmark.aliases??[]),benchmark.hotel??""].map(key).filter(Boolean);
      if(!names.some(name=>key(title).includes(name))||!travelIntent.test(key(title))||nonTravel.test(key(title)))return [];
    }
    seen.add(url);
    return [{id:"q"+index+"r"+(i+1),query:base.query,rank:i+1,title,url,benchmarkAuthor:benchmark?.author,postDate:typeof item.postDate==="string"&&/^\d{8}$/.test(item.postDate)?item.postDate:""}];
  });
  return {...base,status:samples.length?"ok":"empty",samples};
}
type ReviewCandidate={id:string;keyword:string;source?:{url:string};title:string};
export function acceptTopicReviews<T extends ReviewCandidate>(candidates:T[],raw:unknown,signals:SearchSignal[],samples:BlogSample[],options:{requireSeriesReview?:boolean}={}):(T&{review:TopicReview})[]{
  if(!raw||typeof raw!=="object"||!("reviews" in raw)||!Array.isArray(raw.reviews))return [];
  const byId=new Map(candidates.map(c=>[c.id,c]));
  const sampleIds=new Set(samples.map(s=>s.id));
  const decisions=new Set<string>(),articles=new Set<string>(),seenIds=new Set<string>();
  const reviews=raw.reviews;
  const counts=new Map<string,number>();
  for(const item of reviews)if(item&&typeof item.id==="string")counts.set(item.id,(counts.get(item.id)??0)+1);
  return reviews.flatMap(item=>{
    if(!item||typeof item.id!=="string"||counts.get(item.id)!==1||seenIds.has(item.id)||item.accept!==true||typeof item.reason!=="string"||!item.reason.trim()||typeof item.decisionKey!=="string"||!item.decisionKey.trim()||!Array.isArray(item.blogSampleIds))return [];
    const candidate=byId.get(item.id);
    if(!candidate||!safeUrl(candidate.source?.url))return [];
    const ids=[...new Set<string>((item.blogSampleIds as unknown[]).filter((id):id is string=>typeof id==="string"))];
    if(ids.some(id=>!sampleIds.has(id)))return [];
    const decision=key(item.decisionKey);
    const article=typeof item.articleKey==="string"&&item.articleKey.trim().length<=100?key(item.articleKey):"";
    const seriesReviewed=Boolean(article&&item.articleScope==="standalone");
    if(options.requireSeriesReview&&!seriesReviewed)return [];
    if(item.articleScope==="supporting"||!decision||decisions.has(decision)||(article&&articles.has(article)))return [];
    const matched=signals.some(s=>s.provider!=="naver-shopping"&&key(s.keyword)===key(candidate.keyword));
    seenIds.add(item.id);decisions.add(decision);if(article)articles.add(article);
    return [{...candidate,review:{version:1 as const,reason:item.reason.trim().slice(0,240),decisionKey:item.decisionKey.trim().slice(0,100),editorialRank:decisions.size,articleKey:seriesReviewed?item.articleKey.trim().slice(0,100):undefined,seriesReviewed,blogSampleIds:ids.slice(0,3),blogEvidence:ids.slice(0,2).flatMap(id=>samples.filter(s=>s.id===id)),demand:matched||ids.length?"observed" as const:"research" as const}}];
  });
}

/** Query planner returns only short public-facing search subjects, never raw notes. */
export function publicQuerySubjects(raw:unknown):string[]{
  if(!raw||typeof raw!=="object"||!("subjects" in raw)||!Array.isArray(raw.subjects))return [];
  return [...new Set<string>((raw.subjects as unknown[]).flatMap(value=>{
    if(typeof value!=="string")return [];
    const v=value.trim();
    return v.length>=2&&v.length<=40&&/^[\p{L}\p{N} ·()&-]+$/u.test(v)&&!/\d{5,}|전화|연락처|예약번호|여권번호|주소|카드번호/.test(v)?[v]:[];
  }))].slice(0,2);
}
