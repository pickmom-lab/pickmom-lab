import assert from "node:assert/strict";
import test from "node:test";
import { makeTravelTrendSeed, trendForDestination, travelTrendBrief } from "../src/app/travel-series/travel-trend-seed.ts";
import { adaptivePhotoParameters } from "../src/app/components/travel-photo-correction.ts";
const seed=makeTravelTrendSeed({source:"tripdamoa",sourceUrl:"https://invalid.example",asOf:"2026-12-05",country:"말레이시아",region:"코타키나발루",keywords:["골프","골프","리조트"],growthPercent:41,searchInterest:15});
test("keep source metrics separate from firsthand experience and scope to destination",()=>{
  assert.equal(seed.sourceUrl,"https://tripdamoa.co.kr/trending");
  assert.deepEqual(seed.keywords,["골프","리조트"]);
  assert.equal(trendForDestination(seed,"일본","후쿠오카"),undefined);
  assert.equal(trendForDestination(seed,"말레이시아","코타키나발루").growthPercent,41);
  assert.match(travelTrendBrief(seed),/사용자의 방문·구매 경험이 아님/);
  assert.match(travelTrendBrief(seed),/41%/);
  assert.equal(travelTrendBrief(undefined),"");
});
test("photo brightness and channel correction adapt within conservative limits",()=>{
  const pixels=(r,g,b)=>Uint8ClampedArray.from(Array.from({length:100},()=>[r,g,b,255]).flat());
  const dark=adaptivePhotoParameters(pixels(75,80,85));
  const bright=adaptivePhotoParameters(pixels(220,220,220));
  assert.ok(dark.exposure>bright.exposure);
  assert.ok(dark.exposure<=1.14);
  assert.ok(dark.red>dark.blue);
  for(const gain of [dark.red,dark.green,dark.blue])assert.ok(gain>=.94&&gain<=1.06);
  const neutral=adaptivePhotoParameters(pixels(128,128,128));
  assert.equal(neutral.red,1);
  assert.equal(neutral.blue,1);
});
