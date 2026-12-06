import assert from "node:assert/strict";
import {test} from "node:test";
import {parsePastedTravelCities,isRegisteredTravelCity} from "../src/app/travel-series/travel-trend-paste.ts";
import {makeTravelTrendSeed,travelTrendBrief} from "../src/app/travel-series/travel-trend-seed.ts";

const fixture=[
["후쿠오카","일본",121],["부산","국내",120],["오사카","일본",100],["강릉","국내",85],
["도쿄","일본",69],["제주","국내",42],["홍콩","홍콩·마카오뜨는 중",62],["삿포로","일본",51],
["치앙마이","태국",19],["나트랑","베트남",44],["다낭","베트남",43],["상하이","중국",40],
["나고야","일본",40],["가오슝","대만",11],["싱가포르","싱가포르",39],["오키나와","일본뜨는 중",35],
["사이판","괌·사이판뜨는 중",10],["파리","프랑스",4],["발리","인도네시아",34],["푸꾸옥","베트남",undefined]
];
const markdown = "## 🏆 이번 주 인기 여행지 TOP 20\n검색 관심도·유튜브 조회수·트립다모아 예약을 합친 순위\n"+fixture.map(([city,country,interest],i)=>`${i+1}. ${i+1}–[${city}](https://tripdamoa.co.kr/city/${encodeURIComponent(city)})${country}${interest===undefined?"":"검색 관심도 "+interest}[투어](https://tripdamoa.co.kr/city/${encodeURIComponent(city)})[숙소](https://tripdamoa.co.kr/stay/${encodeURIComponent(city)})`).join("\n");
test("pasted actual-format 20 entries preserve country, city, rank and optional interest",()=>{
  const {cities,skipped}=parsePastedTravelCities(markdown);
  assert.equal(skipped,0);
  assert.equal(cities.length,20);
  assert.deepEqual(cities[0],{rank:1,country:"일본",region:"후쿠오카",interest:121});
  assert.equal(cities[1].country,"대한민국");
  assert.equal(cities[6].country,"홍콩");
  assert.equal(cities[16].country,"사이판");
  assert.equal(cities[19].interest,undefined);
  assert.equal(cities[19].region,"푸꾸옥");
});
test("plain text and adjacent country labels work without markdown links",()=>{
  const {cities}=parsePastedTravelCities("1–후쿠오카 일본 검색 관심도 121\n2. 부산\n국내\n검색 관심도 120\n3. 오사카일본검색 관심도 100");
  assert.deepEqual(cities.map(x=>x.region),["후쿠오카","부산","오사카"]);
  assert.deepEqual(cities.map(x=>x.country),["일본","대한민국","일본"]);
});
test("existing cities, aliases and domestic labels skip duplicates without hiding other cities in the same country",()=>{
  const registered=[{country:"일본",region:"후쿠오카"},{country:"베트남",region:"냐짱"},{country:"한국",region:"부산"}];
  const {cities}=parsePastedTravelCities(markdown);
  assert.deepEqual(cities.filter(c=>isRegisteredTravelCity(c,registered)).map(c=>c.region),["후쿠오카","부산","나트랑"]);
  assert.equal(isRegisteredTravelCity({country:"일본",region:"오사카"},registered),false);
  assert.equal(isRegisteredTravelCity({country:"일본",region:"오사카"},[{country:"일본",region:"일본"}]),false);
});
test("import date does not imply ranking date and does not introduce invented keywords",()=>{
  const seed=makeTravelTrendSeed({source:"tripdamoa",sourceUrl:"https://tripdamoa.co.kr/trending",asOf:"2026-12-06",dateBasis:"import",country:"일본",region:"후쿠오카",keywords:[],popularityRank:1,searchInterest:121});
  assert.match(travelTrendBrief(seed),/원본 집계일 미확인/);
  assert.equal(seed.keywords.length,0);
});

test("rendered clipboard rank/arrow and interest can span lines",()=>{
  const {cities}=parsePastedTravelCities("1\n–\n후쿠오카\n일본\n검색 관심도\n121\n2\n↑\n홍콩\n홍콩·마카오\n검색 관심도\n62");
  assert.deepEqual(cities.map(x=>[x.rank,x.region,x.country,x.interest]),[[1,"후쿠오카","일본",121],[2,"홍콩","홍콩",62]]);
  assert.equal(isRegisteredTravelCity(cities[1],[{country:"홍콩·마카오",region:"홍콩"}]),true);
});
