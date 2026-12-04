import assert from "node:assert/strict";
import test from "node:test";
import { destinationId, nhaTrang } from "../src/app/components/trip-photo-library.ts";
import { nhaTrangTopics, travelStages } from "../src/app/components/nha-trang-plan.ts";
import { countryOptions, knownCountriesForRegion, suggestedRegions } from "../src/app/components/trip-geography.ts";

test("European destinations and Asian destinations can infer their country by region alone", () => {
  assert.ok(countryOptions.length >= 249);
  assert.deepEqual(knownCountriesForRegion("  파리 "), ["프랑스"]);
  assert.deepEqual(knownCountriesForRegion("인터라켄"), ["스위스"]);
  assert.deepEqual(knownCountriesForRegion("푸꾸옥"), ["베트남"]);
  assert.deepEqual(knownCountriesForRegion("확인되지 않은 장소"), []);
  assert.ok(suggestedRegions("이탈리아").includes("로마"));
});

test("country and region together identify a photo collection", () => {
  assert.equal(destinationId(" 베트남 ", "나트랑"), nhaTrang.id);
  const ids = [
    nhaTrang.id,
    destinationId("베트남", "푸꾸옥"),
    destinationId("호주", "시드니"),
    destinationId("미국", "하와이"),
    destinationId("캐나다", "시드니"),
  ];
  assert.equal(new Set(ids).size, ids.length);
});

test("Nha Trang opens with 30 distinct candidates spanning all seven stages", () => {
  assert.equal(nhaTrangTopics.length, 30);
  assert.equal(new Set(nhaTrangTopics.map(([, title]) => title)).size, 30);
  assert.deepEqual(travelStages.map((_, stage) => nhaTrangTopics.filter(([value]) => value === stage).length), [3, 3, 2, 12, 5, 3, 2]);
  const priority = nhaTrangTopics.slice(0, 15).map(([, title]) => title);
  for (const keyword of ["오션뷰", "풀빌라", "키즈클럽", "라운딩"]) {
    assert.ok(priority.some(title => title.includes(keyword)));
  }
});
