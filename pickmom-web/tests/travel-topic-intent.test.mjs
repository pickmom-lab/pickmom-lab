import assert from "node:assert/strict";
import { test } from "node:test";
import { getTravelTopicGroup, parseTravelTopicSuggestions } from "../src/app/components/travel-topic-intent.ts";

test("a legacy information topic goes to reservation when the reader needs booking conditions", () => {
  assert.equal(getTravelTopicGroup({ title: "나트랑 알마리조트 4인 가족 객실 정원과 예약 조건", keyword: "알마리조트 4인 객실", kind: "검색 유입형", group: "information" }), "reservation");
  assert.equal(getTravelTopicGroup({ title: "알마리조트 4인 가족 객실과 숙박 비용", keyword: "알마리조트 가족 객실", kind: "검색 유입형" }), "reservation");
});

test("equivalent alternative comparison and general facilities remain distinct", () => {
  assert.equal(getTravelTopicGroup({ title: "알마리조트와 모벤픽 가족 객실 비교", keyword: "깜란 리조트 예약" }), "comparison");
  assert.equal(getTravelTopicGroup({ title: "알마리조트 수영장과 조식 이용 팁", keyword: "알마리조트 시설" }), "information");
  assert.equal(getTravelTopicGroup({ title: "나트랑 공항 픽업 예약 방법", keyword: "나트랑 공항 픽업" }), "reservation");
});

test("search suggestions deduplicate keywords and correct a booking-intent label", () => {
  const topics = parseTravelTopicSuggestions([
    "글감 | 정보형 | 알마리조트 4인 객실 | 알마리조트 4인 가족 객실 예약 조건 | 아동 포함 투숙 가능 여부",
    "글감 | 예약형 | 알마리조트 4인객실 | 알마리조트 객실 예약 방법 | 객실 구성",
    "글감 | 비교형 | 깜란 가족 리조트 | 깜란 가족 리조트 비교 | 가족에게 맞는 숙소 선택",
  ].join("\n"));
  assert.deepEqual(topics.map(({ group }) => group), ["reservation", "comparison"]);
});
