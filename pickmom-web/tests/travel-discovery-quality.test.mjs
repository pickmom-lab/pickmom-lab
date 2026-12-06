import assert from "node:assert/strict";
import {test} from "node:test";
import {buildBlogDiscoveryQueries,normalizeBlogDiscovery,acceptTopicReviews,publicQuerySubjects,benchmarkQueries,benchmarkAuthorFromUrl,relevantTravelSignals} from "../src/app/travel-series/travel-discovery-quality.ts";
import {selectTravelTopicCandidates,travelTopicContextKey} from "../src/app/travel-series/travel-topic-quality.ts";
const trip=(region,travelers=[],details="",season="")=>({region,travelers,details,season,hotel:""});
test("same query strategy adapts across destinations and selected readers without forced activities",()=>{
  for(const region of ["하와이","삿포로","다낭","홍콩","부산","케이프타운","헬싱키"]){
    const signals=[{keyword:region+" 공항 이동",provider:"naver",pc:20,mobile:600},{keyword:region+" 골프",provider:"google"},{keyword:"다른지역 스키",provider:"naver",pc:1000,mobile:1000}];
    const auto=buildBlogDiscoveryQueries(trip(region),signals);
    const family=buildBlogDiscoveryQueries(trip(region,["아이랑"],"골프","1월"),signals,["골프"]);
    const couple=buildBlogDiscoveryQueries(trip(region,["커플"]),signals);
    assert.equal(auto[0],region+" 여행");
    assert.ok(family.some(q=>q.includes("아이와 여행")));
    assert.ok(family.some(q=>q.includes("골프")));
    assert.ok(couple.some(q=>q.includes("커플 여행")));
    assert.ok([auto,family,couple].every(q=>q.length<=4&&q.every(s=>s.includes(region))));
    assert.ok(!auto.some(q=>q.includes("다른지역")));
  }
});
test("free-form notes can prioritize matching real search signals without transmitting private text",()=>{
  const queries=buildBlogDiscoveryQueries(trip("하와이",[],"허니문 헬기 투어, 개인 전화 01012345678"),[{keyword:"하와이 헬기 투어",provider:"google"}]);
  assert.ok(queries.includes("하와이 헬기 투어"));
  assert.ok(!queries.join(" ").includes("01012345678"));
});
test("blog result rank remains exact API sample rank, unavailable and empty are distinct",()=>{
  const items=[{title:"<b>하와이</b> 하나우마베이 예약",link:"https://blog.naver.com/sample/1",postDate:"20261201"},{title:"bad",link:"javascript:alert(1)"},{title:"하와이 아이와 여행",link:"https://blog.naver.com/sample/2"}];
  const result=normalizeBlogDiscovery("하와이 여행",0,{items});
  assert.equal(result.status,"ok");
  assert.deepEqual(result.samples.map(s=>s.rank),[1,3]);
  assert.equal(result.samples[0].title,"하와이 하나우마베이 예약");
  assert.equal(normalizeBlogDiscovery("x",1,null).status,"unavailable");
  assert.equal(normalizeBlogDiscovery("x",1,{items:[]}).status,"empty");
});
test("fail closed, reject missing sources/unknown sample references and deduplicate reviewed decision questions",()=>{
  const candidates=[
    {id:"t0",title:"하와이 추위에 강한 성인만 방문하는 곳",keyword:"하와이 성인 여행",source:{url:"https://example.com"}},
    {id:"t1",title:"마우나케아 별 관측 고지대 복장",keyword:"마우나케아 별보기",source:{url:"https://example.com/mountain"}},
    {id:"t2",title:"마우나케아 별 관측 준비",keyword:"마우나케아 준비물",source:{url:"https://example.com/mountain"}},
    {id:"t3",title:"다른 지역 체험",keyword:"다른 체험",source:{url:"https://example.com/other"}},
    {id:"t4",title:"공식 근거 없음",keyword:"근거 없음"}];
  const accept=(id,decisionKey,blogSampleIds=[])=>({id,accept:true,reason:"테스트용 검수 응답",decisionKey,blogSampleIds});
  const raw={reviews:[{...accept("t0","adult"),accept:false},accept("t1","mountain clothing",["q0r1"]),accept("t2","mountain clothing"),accept("t3","wrong",["fake"]),accept("t4","no source")]};
  const samples=normalizeBlogDiscovery("하와이 여행",0,{items:[{title:"마우나케아 별보기",link:"https://blog.naver.com/test/1"}]}).samples;
  assert.deepEqual(acceptTopicReviews(candidates,null,[],samples),[]);
  const accepted=acceptTopicReviews(candidates,raw,[],samples);
  assert.deepEqual(accepted.map(c=>c.id),["t1"]);
  assert.equal(accepted[0].review.demand,"observed");
  assert.equal(acceptTopicReviews(candidates,{reviews:[accept("t1","mountain")]},[],[])[0].review.demand,"research");
  assert.deepEqual(acceptTopicReviews(candidates,{reviews:[accept("t1","mountain"),{...accept("t1","mountain"),accept:false}]},[],[]),[]);
});
test("unreviewed legacy web candidates excluded, protected user work and reviewed results retained",()=>{
  const old={id:"evidence-web-old",title:"하와이 추위에 강한 어른만 오는 곳",keyword:"하와이 추위"};
  const candidate={id:"evidence-web-new",title:"하와이 하나우마베이 예약",keyword:"하와이 하나우마베이 예약",review:{version:1,reason:"검수",decisionKey:"hanauma",blogSampleIds:[],demand:"observed"}};
  assert.deepEqual(selectTravelTopicCandidates(trip("하와이"),[old,candidate]).map(c=>c.id),["evidence-web-new"]);
  const protectedCopy={...old,id:"protected"};
  assert.equal(selectTravelTopicCandidates(trip("하와이"),[old,candidate],[protectedCopy]).length,1);
  assert.equal(protectedCopy.title,old.title);
});

test("public note query plan is limited and rejects obvious personal identifiers",()=>{
  assert.deepEqual(publicQuerySubjects({subjects:["별 관측 투어","01012345678","예약번호 123","헬기 투어","골프"]}),["별 관측 투어","헬기 투어"]);
  assert.deepEqual(publicQuerySubjects({subjects:["https://example.com","메일@test.com",""]}),[]);
});

test("changing conditions invalidates review without affecting protected work",()=>{
 const original=trip("하와이",["커플"],"별 관측","1월");
 const candidate={id:"evidence-web-reviewed",title:"하와이 별 관측",review:{version:1,reason:"검수",decisionKey:"stars",blogSampleIds:[],demand:"observed",contextKey:travelTopicContextKey(original)}};
 assert.equal(selectTravelTopicCandidates(original,[candidate]).length,1);
 assert.equal(selectTravelTopicCandidates({...original,details:"스노클링"},[candidate]).length,0);
 assert.equal(selectTravelTopicCandidates({...original,travelers:["아이랑"]},[candidate]).length,0);
});

test("observed unrelated search signals are removed, named travel terms remain",()=>{
 const cases=[
 ["호주",["호주 수도","호주 국기","호주 워홀"],["호주 날씨","호주 환율","호주 패키지"]],
 ["시드니",["시드니 스위니","시드니 올림픽 야구","시드니 스위니 디시"],["시드니 오페라 하우스","시드니 날씨","시드니 하버 크루즈"]],
 ["하와이",["하와이안 피자","하와이대저택"],["하와이 시차","하와이 거북이 스노클링"]],
 ["괌",["괌 부동산"],["괌 PIC 골드패스 여행","괌 돌핀투어"]],
 ["나트랑",["나트랑 취업"],["나트랑 날씨","나트랑 판랑 사막투어"]]];
 for(const [region,bad,good] of cases){
  const signals=[...bad,...good].map(keyword=>({keyword,provider:"google"}));
  assert.deepEqual(relevantTravelSignals(trip(region),signals).map(s=>s.keyword),good);
 }
 assert.deepEqual(relevantTravelSignals(trip("괌"),[]),[]);
});
test("BP query uses at most two authors and verifies source author and destination",()=>{
 assert.deepEqual(benchmarkQueries("나트랑",[8,37,56]).map(q=>q.author),["hyoyeol","mojji486_"]);
 assert.equal(benchmarkAuthorFromUrl("https://blog.naver.com.evil.test/hyoyeol/1"),"");
 assert.equal(benchmarkAuthorFromUrl("https://m.blog.naver.com/hyoyeol/1"),"hyoyeol");
 const result=normalizeBlogDiscovery("괌 여행 hyoyeol",4,{items:[
 {title:"괌 PIC 골드패스 가족여행",link:"https://blog.naver.com/hyoyeol/1"},
 {title:"나트랑 마사지",link:"https://blog.naver.com/hyoyeol/2"},
 {title:"괌 돌핀투어",link:"https://blog.naver.com/other/3"},
 {title:"괌 여행 준비",link:"https://m.blog.naver.com/hyoyeol/4"}
 ]},{author:"hyoyeol",region:"괌"});
 assert.deepEqual(result.samples.map(s=>s.rank),[1,4]);
 assert.equal(result.samples[0].benchmarkAuthor,"hyoyeol");
 const aus=normalizeBlogDiscovery("호주 여행 mojji486_",4,{items:[{title:"시드니 하버 디너크루즈",link:"https://blog.naver.com/mojji486_/1"}]},{author:"mojji486_",region:"호주",aliases:["시드니"]});
 assert.equal(aus.samples.length,1);
});
test("standalone article gate rejects supporting detail and duplicates even with different decision keys",()=>{
 const titles=["호텔 객실","호텔 조식","호텔 수영장","하버 디너크루즈","여행 경비","다른 글"];
 const candidates=titles.map((title,i)=>({id:"t"+i,title,keyword:title,source:{url:"https://example.com/"+i}}));
 const review=(i,articleKey,articleScope="standalone")=>({id:"t"+i,accept:true,reason:"test",decisionKey:"decision"+i,articleKey,articleScope,blogSampleIds:[]});
 const raw={reviews:[review(0,"hotel guide"),review(1,"hotel guide"),review(2,"hotel guide","supporting"),review(3,"cruise"),review(4,"budget"),{id:"t5",accept:true,reason:"test",decisionKey:"old",blogSampleIds:[]}]};
 const signals=candidates.map(t=>({keyword:t.keyword,provider:"google"}));
 const accepted=acceptTopicReviews(candidates,raw,signals,[],{requireSeriesReview:true});
 assert.deepEqual(accepted.map(t=>t.id),["t0","t3","t4"]);
 assert.ok(accepted.every(t=>t.review.seriesReviewed));
 assert.deepEqual(acceptTopicReviews(candidates,null,signals,[],{requireSeriesReview:true}),[]);
});
