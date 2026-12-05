import assert from "node:assert/strict";
import test from "node:test";
import { parseTop500, classifyTravelKeyword, rankTravelMarkets, koreaDate, isTodayRanking, replaceLatestRankCache, readLatestRankCache } from "../src/app/travel-series/datalab-top500.ts";

const fixture = Array.from({length:500}, (_,i)=>({rank:i+1,keyword:["대마도배편","보홀육상투어","후쿠오카골프","코타키나발루리조트","오사카라피트","항공권","일본베트남여행","상해보험","세부사항"][i] ?? "미분류테스트"+(i+1)}));
test("exact complete 500 ranks required; no partial ranking",()=>{
  const text=fixture.map(r=>r.rank+"\t"+r.keyword).join("\n");
  assert.equal(parseTop500("순위\t검색어\n"+text).length,500);
  assert.equal(parseTop500(fixture.map(r=>r.rank+"\n"+r.keyword).join("\n"))[499].rank,500);
  assert.equal(parseTop500(fixture.map(r=>'"'+r.rank+'","'+r.keyword+'"').join("\n")).length,500);
  assert.throws(()=>parseTop500(fixture.slice(0,499).map(r=>r.rank+" "+r.keyword).join("\n")));
  assert.throws(()=>parseTop500(text.replace("500\t","499\t")));
});
test("country and region clues preserve original keyword; generic or multi-market queries are held",()=>{
  assert.deepEqual(classifyTravelKeyword("부산후쿠오카배편"),{country:"일본",regions:["후쿠오카"]});
  assert.deepEqual(classifyTravelKeyword("보홀육상투어"),{country:"필리핀",regions:["보홀"]});
  assert.deepEqual(classifyTravelKeyword("베트남푸꾸옥골프"),{country:"베트남",regions:["푸꾸옥"]});
  for(const keyword of ["항공권","일본베트남여행","상해보험","세부사항"])assert.equal(classifyTravelKeyword(keyword),undefined);
});
test("country scores use ranks only, no invented demand, and manual correction is explicit",()=>{
  const result=rankTravelMarkets(fixture);
  assert.equal(result.countries[0].country,"일본");
  assert.equal(result.countries[0].count,3);
  assert.equal(result.countries[0].score,500+498+496);
  assert.equal(result.classified,5);
  assert.equal(result.unclassified.length,495);
  const revised=rankTravelMarkets(fixture,{"항공권":"태국"});
  assert.equal(revised.classified,6);
  assert.equal(revised.countries.find(x=>x.country==="태국").count,1);
});

test("latest snapshot replaces prior days and cannot grow into a history array",()=>{
  const first=replaceLatestRankCache(undefined,"2026-12-04",fixture,"2026-12-05");
  first.overrides={"항공권":"태국"};
  const next=replaceLatestRankCache(first,"2026-12-05",fixture,"2026-12-05");
  assert.equal(next.snapshot.date,"2026-12-05");
  assert.equal(next.snapshot.rows.length,500);
  assert.deepEqual(next.overrides,{});
  assert.equal(Array.isArray(next),false);
  assert.throws(()=>replaceLatestRankCache(next,"2026-12-04",fixture,"2026-12-05"));
  assert.throws(()=>replaceLatestRankCache(next,"2026-12-06",fixture,"2026-12-05"));
  assert.throws(()=>replaceLatestRankCache(next,"2026-12-05",fixture.slice(0,499),"2026-12-05"));
  assert.equal(isTodayRanking(first,"2026-12-05"),false);
  assert.equal(isTodayRanking(next,"2026-12-05"),true);
});
test("legacy history migrates only the newest valid snapshot and keeps its corrections",()=>{
  const first=replaceLatestRankCache(undefined,"2026-12-03",fixture,"2026-12-05");
  const next=replaceLatestRankCache(first,"2026-12-04",fixture,"2026-12-05");
  next.overrides={"항공권":"태국","없는검색어":"일본"};
  const bad={...next,snapshot:{...next.snapshot,date:"2026-12-05",rows:fixture.slice(0,499)}};
  const migrated=readLatestRankCache([first,bad,next],"2026-12-05");
  assert.equal(migrated.snapshot.date,"2026-12-04");
  assert.deepEqual(migrated.overrides,{"항공권":"태국"});
  assert.deepEqual(readLatestRankCache(migrated,"2026-12-05"),migrated);
  assert.equal(koreaDate(new Date("2026-12-04T15:00:00Z")),"2026-12-05");
});
