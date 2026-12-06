import type { Trip } from "./travel-plan";
import type { SearchSignal } from "./travel-topic-evidence";

export type BlogSample = { id:string; query:string; rank:number; title:string; url:string; postDate:string };
export type BlogDiscovery = { query:string; checkedAt?:string; status:"ok"|"empty"|"unavailable"; samples:BlogSample[] };
export type TopicReview = { version:1; reason:string; decisionKey:string; blogSampleIds:string[]; blogEvidence?:BlogSample[]; contextKey?:string; editorialRank?:number; demand:"observed"|"research" };
const key=(v:string)=>v.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const audiences:Record<string,string>={"아이랑":"아이와 여행","커플":"커플 여행","대가족":"대가족 여행","부모님이랑":"부모님과 여행","성인 3인 이상":"성인 3인 여행"};
const amount=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:typeof v==="string"&&/^\d+$/.test(v)?Number(v):undefined;
export function exactDemand(signal:SearchSignal){
  const pc=amount(signal.pc),mobile=amount(signal.mobile);
  return signal.provider==="naver"&&pc!==undefined&&mobile!==undefined?pc+mobile:-1;
}
export function buildBlogDiscoveryQueries(trip:Trip, signals:SearchSignal[], publicSubjects:string[]=[]):string[]{
  const region=trip.region.trim().slice(0,60);
  if(!region)return [];
  const hotel=trip.hotel.trim().slice(0,100);
  const ranked=[...signals].filter(s=>key(s.keyword).includes(key(region))||(hotel&&key(s.keyword).includes(key(hotel)))).sort((a,b)=>exactDemand(b)-exactDemand(a));
  // Never transmit a raw free-form personal note to the blog-search API.
  // The full note remains the web-research context; only public search terms are used here.
  const focused=publicSubjects.map(s=>s.trim().slice(0,40)).filter(Boolean);
  const noteTokens=trip.details.normalize("NFKC").match(/[\p{L}\p{N}]{2,}/gu)??[];
  const relevant=ranked.find(s=>noteTokens.some(token=>key(token).length>=2&&key(s.keyword).replace(key(region),"").includes(key(token))));
  const audience=trip.travelers.map(member=>audiences[member]).filter(Boolean).join(" ");
  const basis=region+" 여행";
  const scoped=[region,hotel||"",audience,trip.season.trim()].filter(Boolean).join(" ");
  const queries=[basis,scoped!==region?scoped:"",focused.length?[region,focused[0],audience].filter(Boolean).join(" "):relevant?.keyword??"",...ranked.map(s=>s.keyword)];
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
export function normalizeBlogDiscovery(query:string,index:number,raw:unknown):BlogDiscovery {
  const base={query:query.trim().slice(0,150),checkedAt:new Date().toISOString(),samples:[] as BlogSample[]};
  if(!raw||typeof raw!=="object"||!("items" in raw)||!Array.isArray(raw.items))return {...base,status:"unavailable"};
  const seen=new Set<string>();
  const samples=raw.items.slice(0,5).flatMap((item,i)=>{
    if(!item||typeof item.title!=="string")return [];
    const title=item.title.replace(/<[^>]*>/g,"").trim().slice(0,180),url=safeUrl(item.link);
    if(!title||!url||seen.has(url))return [];
    seen.add(url);
    return [{id:"q"+index+"r"+(i+1),query:base.query,rank:i+1,title,url,postDate:typeof item.postDate==="string"&&/^\d{8}$/.test(item.postDate)?item.postDate:""}];
  });
  return {...base,status:samples.length?"ok":"empty",samples};
}
type ReviewCandidate={id:string;keyword:string;source?:{url:string};title:string};
export function acceptTopicReviews<T extends ReviewCandidate>(candidates:T[],raw:unknown,signals:SearchSignal[],samples:BlogSample[]):(T&{review:TopicReview})[]{
  if(!raw||typeof raw!=="object"||!("reviews" in raw)||!Array.isArray(raw.reviews))return [];
  const byId=new Map(candidates.map(c=>[c.id,c]));
  const sampleIds=new Set(samples.map(s=>s.id));
  const decisions=new Set<string>(),seenIds=new Set<string>();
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
    if(!decision||decisions.has(decision))return [];
    const matched=signals.some(s=>key(s.keyword)===key(candidate.keyword));
    seenIds.add(item.id);decisions.add(decision);
    return [{...candidate,review:{version:1 as const,reason:item.reason.trim().slice(0,240),decisionKey:item.decisionKey.trim().slice(0,100),editorialRank:decisions.size,blogSampleIds:ids.slice(0,3),blogEvidence:ids.slice(0,2).flatMap(id=>samples.filter(s=>s.id===id)),demand:matched||ids.length?"observed" as const:"research" as const}}];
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
