import assert from "node:assert/strict";
import { test } from "node:test";
import { travelPublicationRows, isNaverPostUrl } from "../src/app/components/travel-publication.ts";
import { getTravelTopicGroup } from "../src/app/components/travel-topic-intent.ts";

test("a destination can manage selected posts across multiple series", () => {
  const series = [
    { id: "a", destination: "나트랑", topics: [{ id: "second", status: "작성 예정", queuedAt: 20 }, { id: "idea", status: "아이디어" }] },
    { id: "b", destination: "나트랑", topics: [{ id: "first", status: "작성 예정", queuedAt: 10 }] },
    { id: "c", destination: "오사카", topics: [{ id: "elsewhere", status: "작성 예정" }] },
  ];
  const posts = new Map([["b/first", { status: "발행 준비", title: "첫 글 원고" }]]);
  const rows = () => travelPublicationRows(series, posts).filter(({ series }) => series.destination === "나트랑");
  assert.deepEqual(rows().map(({ key }) => key), ["b/first", "a/second"]);
  assert.equal(rows().find(({ status }) => status !== "발행 완료").key, "b/first");
  posts.set("b/first", { status: "발행 완료", title: "첫 글 발행", url: "https://blog.naver.com/pickmom/123" });
  assert.equal(rows().find(({ status }) => status !== "발행 완료").key, "a/second");
  assert.equal(rows()[0].post.title, "첫 글 발행");
});

test("promotion topics belong to reservation even when the title compares offers", () => {
  assert.equal(getTravelTopicGroup({ title: "나트랑 호텔 쿠폰 혜택 비교", keyword: "나트랑 호텔 할인", group: "comparison" }), "reservation");
  assert.equal(getTravelTopicGroup({ title: "나트랑 리조트 두 곳 비교", keyword: "나트랑 리조트 비교" }), "comparison");
});

test("publication requires a specific Naver post address", () => {
  assert.equal(isNaverPostUrl("https://blog.naver.com/pickmom/123456789"), true);
  assert.equal(isNaverPostUrl("https://m.blog.naver.com/PostView.naver?blogId=pickmom&logNo=123"), true);
  assert.equal(isNaverPostUrl("https://blog.naver.com/pickmom"), false);
  assert.equal(isNaverPostUrl("https://blog.naver.com.example.org/pickmom/123"), false);
});
