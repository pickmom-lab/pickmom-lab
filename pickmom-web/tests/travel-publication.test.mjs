import assert from "node:assert/strict";
import { test } from "node:test";
import { travelPublicationQueue, isNaverPostUrl } from "../src/app/components/travel-publication.ts";

test("travel publication queue keeps selection order and advances only after completion", () => {
  const topics = [
    { id: "second", status: "작성 예정", queuedAt: 20 },
    { id: "first", status: "작성 예정", queuedAt: 10 },
    { id: "legacy", status: "작성 예정" },
    { id: "excluded", status: "제외" },
  ];
  const posts = new Map([["trip/first", "발행 준비"], ["other/second", "발행 완료"]]);
  const ids = () => travelPublicationQueue("trip", topics, posts).map(({ id }) => id);
  assert.deepEqual(ids(), ["legacy", "first", "second"]);
  posts.set("trip/legacy", "발행 완료");
  assert.deepEqual(ids(), ["first", "second"]);
  posts.set("trip/first", "발행 완료");
  assert.deepEqual(ids(), ["second"]);
  assert.equal(topics[0].id, "second");
});

test("publication requires a specific Naver post address", () => {
  assert.equal(isNaverPostUrl("https://blog.naver.com/pickmom/123456789"), true);
  assert.equal(isNaverPostUrl("https://m.blog.naver.com/PostView.naver?blogId=pickmom&logNo=123"), true);
  assert.equal(isNaverPostUrl("https://blog.naver.com/pickmom"), false);
  assert.equal(isNaverPostUrl("https://blog.naver.com.example.org/pickmom/123"), false);
});
