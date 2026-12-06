import assert from "node:assert/strict";
import {test} from "node:test";
import {buildBlogDiscoveryQueries,normalizeBlogDiscovery,acceptTopicReviews,publicQuerySubjects} from "../src/app/travel-series/travel-discovery-quality.ts";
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
