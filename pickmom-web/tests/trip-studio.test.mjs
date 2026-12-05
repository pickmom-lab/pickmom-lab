import assert from "node:assert/strict";
import test from "node:test";
import { buildProductTopic } from "../src/app/travel-series/booking-product.ts";
import { buildVerifiedBookingTopics } from "../src/app/travel-series/verified-booking-plan.ts";
import { destinationId, nhaTrang } from "../src/app/components/trip-photo-library.ts";
import { nhaTrangTopics, travelStages } from "../src/app/components/nha-trang-plan.ts";
import { countryForWholeProject, countryOptions, knownCountriesForRegion, notesForTripStop, parseTripRoute, suggestedRegions } from "../src/app/components/trip-geography.ts";
import { buildPartyRoomTopics, buildTravelDecisionTopics, partyComposition } from "../src/app/travel-series/travel-plan.ts";
import { buildEvidenceTopics, inferPreparationStage, topicIntent } from "../src/app/travel-series/travel-topic-evidence.ts";
import { buildHawaiiPlaceTopics, hawaiiPlanningKeyword } from "../src/app/travel-series/hawaii-topic-plan.ts";
import { editorialTargets, selectEditorialBatch } from "../src/app/travel-series/editorial-batch.ts";

test("the fallback pool keeps generic flight questions informational when product candidates are limited", () => {
  const trip = { region: "푸꾸옥", hotel: "", details: "아이와 키즈 프로그램", season: "", travelers: ["아이랑"] };
  const candidates = buildTravelDecisionTopics(trip).map(topic => ({
    ...topic, stage: travelStages.indexOf(topic.stage), owner: { id: trip.region },
  }));
  const plan = selectEditorialBatch(candidates, { 예약형: 3, 정보형: 3, 비교형: 2 });
  assert.deepEqual(plan.picked, { 예약형: 10, 정보형: 11, 비교형: 8 });
  assert.equal(new Set(plan.topics.map(topic => topic.title)).size, plan.topics.length);
  assert.ok(candidates.filter(topic => topic.stage === 2).every(topic => topic.kind === "정보형"));
  assert.deepEqual([...new Set(plan.topics.map(topic => topic.stage))], [0, 1, 2, 3, 4, 5, 6]);
});

test("the Hawaii campaign fills 30 slots using the existing ratio and excludes copies", () => {
  const mix = { 예약형: 3, 정보형: 3, 비교형: 2 };
  const candidates = ["하와이", "와이키키", "힐로"].flatMap(region =>
    buildHawaiiPlaceTopics(region).map(topic => ({ ...topic, owner: { id: region } })));
  const extra = { ...candidates[0], id: "duplicate-copy" };
  const batch = selectEditorialBatch([...candidates, extra], mix);
  assert.deepEqual(editorialTargets(30, mix), { 예약형: 11, 정보형: 11, 비교형: 8 });
  assert.equal(batch.topics.length, 30);
  assert.deepEqual(batch.picked, batch.targets);
  assert.equal(new Set(batch.topics.map(topic => topic.title)).size, 30);
  assert.equal(selectEditorialBatch(candidates.slice(0, 2), mix).topics.length, 2);
  const completed = { ...candidates[0], id: "published-copy", status: "발행 완료" };
  assert.ok(selectEditorialBatch([...candidates, completed], mix).topics.every(topic => topic.title !== completed.title));
});

test("the original Nha Trang stages keep their distribution and fill the same editorial mix", () => {
  const groups = { reservation: "예약형", information: "정보형", comparison: "비교형" };
  const candidates = nhaTrangTopics.map(([stage, title, key], index) => ({ id: String(index), title, stage, kind: groups[key], status: "아이디어", owner: { id: "나트랑" } }));
  const plan = selectEditorialBatch(candidates, { 예약형: 3, 정보형: 3, 비교형: 2 });
  assert.equal(plan.topics.length, 30);
  assert.deepEqual(plan.picked, { 예약형: 11, 정보형: 11, 비교형: 8 });
});

test("an unstaged travel topic can join the appropriate preparation step", () => {
  assert.equal(inferPreparationStage("와이키키 호텔 객실 정원"), 3);
  assert.equal(inferPreparationStage("와이키키 공항 셔틀"), 6);
  assert.equal(inferPreparationStage("호놀룰루에서 힐로로 가는 항공권"), 2);
  assert.equal(inferPreparationStage("제목 없는 메모"), undefined);
  assert.equal(hawaiiPlanningKeyword("evidence-place-hilo-rental"), "힐로 공항 렌터카 픽업 늦은 도착");
});

test("Hawaii common and regional queues carry distinct sourced topics without invented demand", () => {
  const common = buildHawaiiPlaceTopics("하와이");
  const waikiki = buildHawaiiPlaceTopics("와이키키", [{ keyword: "와이키키 트롤리", provider: "google" }]);
  const hilo = buildHawaiiPlaceTopics("힐로");
  const all = [...common, ...waikiki, ...hilo];
  assert.equal(all.length, 41);
  assert.ok(waikiki.some(topic => topic.id.endsWith("-hanauma-backup")));
  assert.ok(hilo.some(topic => topic.id.endsWith("-wailuku-both")));
  assert.equal(new Set(all.map(topic => topic.id)).size, all.length);
  assert.ok(all.every(topic => topic.evidence.length > 0));
  assert.equal(waikiki.find(topic => topic.id.endsWith("-trolley")).keyword, "와이키키 트롤리");
  assert.equal(hilo.find(topic => topic.id.endsWith("-market")).search, undefined);
  assert.ok(hilo.every(topic => !topic.title.includes("다이아몬드 헤드")));
});

test("recognized Hawaii destinations form separate regional projects", () => {
  assert.deepEqual(parseTripRoute("하와이 와이키키 힐로"), { country: "미국", parent: "하와이", places: ["와이키키", "힐로"] });
  assert.deepEqual(parseTripRoute("Waikīkī"), { country: "미국", parent: "하와이", places: ["와이키키"] });
  assert.equal(parseTripRoute("하와이"), undefined);
});

test("separate itinerary stops are not interpreted as geographic children of the first stop", () => {
  assert.deepEqual(parseTripRoute("오슬로, 그뤼네를뢰카, 비그되"), { parent: "노르웨이", country: "노르웨이", places: ["오슬로", "그뤼네를뢰카", "비그되"], itinerary: ["오슬로", "그뤼네를뢰카", "비그되"] });
  const spain = { country: "스페인", parent: "스페인", places: ["바르셀로나", "마요르카"], itinerary: ["바르셀로나", "마요르카"] };
  assert.deepEqual(parseTripRoute("바르셀로나, 마요르카"), spain);
  assert.deepEqual(parseTripRoute("바르셀로나 마요르카"), spain);
  assert.equal(notesForTripStop("마요르카에서 웨딩 스냅", "바르셀로나", spain.places), "");
  assert.equal(notesForTripStop("마요르카에서 웨딩 스냅", "마요르카", spain.places), "마요르카에서 웨딩 스냅");
  assert.equal(parseTripRoute("로스 앤젤레스"), undefined);
});

test("hotel suggestions become distinct decision topics and retain the actual observed search phrase", () => {
  const hotel = "Sheraton Princess Kaiulani Waikiki Beach";
  const observed = [
    { keyword: "쉐라톤 프린세스 카이울라니 조식", provider: "google" },
    { keyword: "쉐라톤 프린세스 카이울라니 조식 가격", provider: "google" },
    { keyword: "쉐라톤 프린세스 카이울라니 위치", provider: "google" },
    { keyword: "sheraton princess kaiulani parking", provider: "google" },
  ];
  const topics = buildEvidenceTopics(hotel, "하와이", observed, 2, 2);
  assert.equal(topics.filter(topic => topicIntent(topic.title) === "breakfast").length, 1);
  assert.equal(topics.find(topic => topic.id === "evidence-breakfast").keyword, observed[0].keyword);
  assert.equal(topics.find(topic => topic.id === "evidence-parking").keyword, observed[3].keyword);
  assert.ok(topics.find(topic => topic.id === "evidence-occupancy").evidence[0].url.includes("marriott.com"));
  assert.equal(topics.find(topic => topic.id === "evidence-fee").search, undefined);
  assert.ok(topics.every(topic => !/항공권|준비물/.test(topic.title)));
  assert.deepEqual(buildEvidenceTopics("Unverified Example Hotel", "하와이", []), []);
});

test("a country itinerary and its local projects have separate collections", () => {
  assert.equal(countryForWholeProject("Switzerland"), "스위스");
  assert.equal(countryForWholeProject("스위스"), "스위스");
  assert.equal(countryForWholeProject("인터라켄"), undefined);
  assert.notEqual(destinationId("스위스", "스위스", "country"), destinationId("스위스", "인터라켄"));
});

test("room suggestions use exact party sizes and add comparisons for adult triples and larger families", () => {
  assert.deepEqual(partyComposition, {
    아이랑: { adults: 2, children: 2 }, 부모님이랑: { adults: 4, children: 2 }, 대가족: { adults: 6, children: 2 },
    커플: { adults: 2, children: 0 }, "성인 3인 이상": { adults: 3, children: 0 },
  });
  for (const [member, keyword] of [["성인 3인 이상", "트리플룸"], ["부모님이랑", "6인 가족"], ["대가족", "8인 가족"]]) {
    const topics = buildPartyRoomTopics({ region: "인터라켄", travelers: [member], season: "", hotel: "", details: "" });
    assert.ok(topics.some(topic => topic.kind === "예약형"));
    assert.ok(topics.some(topic => topic.kind === "비교형" && topic.keyword.includes(keyword)));
  }
});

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

test("an official product is assigned to its stage for any supplied destination", () => {
  const product = { category: "숙소·객실", name: "Hotel Sample Double", url: "https://hotel.example/rooms/double?utm_source=test#top", decision: "성인 2명 조식과 침대 조건" };
  const topic = buildProductTopic("리스본", product);
  assert.equal(topic.kind, "예약형");
  assert.equal(topic.stage, "숙소 예약");
  assert.match(topic.title, /^리스본 Hotel Sample Double/);
  assert.equal(topic.evidence[0].url, "https://hotel.example/rooms/double");
  assert.equal(buildProductTopic("방콕", { ...product, category: "패키지여행" }).stage, "일정과 예산");
  assert.equal(buildProductTopic("도쿄", { ...product, url: "javascript:alert(1)" }), undefined);
  assert.equal(buildProductTopic("서울", { ...product, name: "" }), undefined);
});

test("confirmed room topics work with Korean and English place names and no hotel input", () => {
  const trip = { region: "마요르카", hotel: "", details: "", season: "", travelers: ["커플"] };
  const topics = buildVerifiedBookingTopics(trip, false);
  assert.equal(topics.filter(topic => topic.stage === "숙소 예약").length, 9);
  assert.ok(topics.every(topic => topic.kind === "예약형" && topic.evidence[0].url.startsWith("https://")));
  assert.deepEqual(topics.map(topic => topic.id), buildVerifiedBookingTopics({ ...trip, region: "Mallorca" }, false).map(topic => topic.id));
  assert.equal(buildVerifiedBookingTopics({ ...trip, travelers: ["아이랑"] }, true).some(topic => topic.id === "booking-cap-rocat"), false);
  assert.equal(buildVerifiedBookingTopics({ ...trip, hotel: "주메이라" }, false)[0].id, "booking-jumeirah-port");
  assert.deepEqual(buildVerifiedBookingTopics({ ...trip, region: "자료 없는 지역" }, false), []);
});
