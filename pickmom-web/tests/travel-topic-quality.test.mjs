import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesTravelAudience, selectTravelTopicCandidates, travelResearchContext, travelTopicEvidenceLevel, measuredMonthlyDemand } from "../src/app/travel-series/travel-topic-quality.ts";

const trip = (travelers, extra = {}) => ({ region:"나트랑", hotel:"", season:"1월", travelers, details:"", ...extra });
const topic = (id, title, extra = {}) => ({ id, title, ...extra });

test("switching audience removes conflicting generated topics without losing protected work", () => {
  const family = topic("family", "나트랑 4인 가족 객실 비교");
  const couple = topic("couple", "나트랑 커플 오션뷰 객실 비교");
  const large = topic("large", "나트랑 대가족 8인 풀빌라 비교");
  const neutral = topic("neutral", "나트랑 공항 픽업 위치");
  const items = [family, couple, large, neutral];
  assert.deepEqual(selectTravelTopicCandidates(trip(["커플"]), items).map(x => x.id), ["couple","neutral"]);
  assert.deepEqual(selectTravelTopicCandidates(trip(["대가족"]), items).map(x => x.id), ["large","neutral"]);
  assert.deepEqual(selectTravelTopicCandidates(trip(["아이랑"]), items).map(x => x.id), ["family","neutral"]);
  assert.equal(matchesTravelAudience(trip(["커플"]), topic("bad-note","나트랑 조식", {note:"아동 조식 추가 요금 확인"})), false);
  const protectedCopy = topic("approved","나트랑 공항 픽업 위치");
  assert.deepEqual(selectTravelTopicCandidates(trip(["커플"]), items, [family, protectedCopy]).map(x => x.id), ["couple"]);
  assert.equal(family.title, "나트랑 4인 가족 객실 비교");
});

test("real matching signals and linked sources rank above unsupported duplicates", () => {
  const keyword = "나트랑 골프장 비교";
  const unverified = topic("seed", keyword, { keyword });
  const wrongSignal = topic("wrong", keyword, { keyword, search:{keyword:"서울 맛집",provider:"naver"} });
  const evidenced = topic("verified", keyword, { keyword, search:{keyword,provider:"google"},evidence:[{url:"https://example.com/official"}] });
  const sourceOnly = topic("source", "나트랑 축제 일정", {evidence:[{url:"https://example.com/event"}]});
  assert.equal(travelTopicEvidenceLevel(wrongSignal), 0);
  assert.equal(travelTopicEvidenceLevel(evidenced), 3);
  assert.deepEqual(selectTravelTopicCandidates(trip([]),[unverified,wrongSignal,sourceOnly,evidenced]).map(x=>x.id),["verified","source"]);
  assert.deepEqual(selectTravelTopicCandidates(trip([]),[]),[]);
});

test("all meaningful request changes invalidate research context; equivalent order is stable", () => {
  const base = trip(["아이랑"], {hotel:"알마", details:"골프"});
  const key = travelResearchContext(base);
  for (const patch of [{region:"다낭"},{hotel:"모벤픽"},{season:"2월"},{travelers:["커플"]},{details:"호핑"},{itinerary:["나트랑","깜란"]},{routeOrigin:"서울"}]) {
    assert.notEqual(travelResearchContext({...base,...patch}),key);
  }
  assert.equal(travelResearchContext({...base,details:" 골프 "}),key);
  assert.equal(travelResearchContext(trip(["아이랑","대가족"])),travelResearchContext(trip(["대가족","아이랑"])));
});


test("automatic audience leaves demand-led regional topics open and ranks comparable Naver counts",()=>{
  const tripWithoutAudience=trip([]);
  const item=(id,keyword,pc,mobile,provider="naver")=>topic(id,keyword,{keyword,search:{keyword,provider,pc,mobile},evidence:[{url:"https://example.com/source"}]});
  const hotel=item("room","나트랑 가족 객실",20,100);
  const activity=item("festival","나트랑 축제",50,1000);
  const golf=item("golf","나트랑 골프",200,300);
  const unknown=item("unknown","나트랑 야시장","<10",500);
  const suggestion=item("google","나트랑 커플 투어",1000,1000,"google");
  assert.equal(measuredMonthlyDemand(activity),1050);
  assert.equal(measuredMonthlyDemand(unknown),undefined);
  assert.equal(measuredMonthlyDemand(suggestion),undefined);
  assert.deepEqual(selectTravelTopicCandidates(tripWithoutAudience,[hotel,golf,activity,unknown,suggestion]).map(x=>x.id),["festival","golf","room","unknown","google"]);
});
