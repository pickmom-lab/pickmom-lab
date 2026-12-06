import test from "node:test";
import assert from "node:assert/strict";
import {
  englishInboundQueries, englishKoreaDestination, isInboundTravelSuggestion,
  parseShoppingTravelClicks, shoppingTravelKeywords,
} from "../src/app/travel-series/travel-keyword-sources.ts";
import { acceptTopicReviews } from "../src/app/travel-series/travel-discovery-quality.ts";
import { monthlySearch } from "../src/app/travel-series/travel-topic-board.ts";

test("English demand travels with a Korean project and a verified local name", () => {
  assert.equal(englishKoreaDestination("대한민국", "서울특별시"), "Seoul");
  assert.equal(englishKoreaDestination("대한민국", "대한민국"), "South Korea");
  assert.equal(englishKoreaDestination("대한민국", "전라남도"), "");
  assert.equal(englishKoreaDestination("호주", "시드니"), "");
  assert.deepEqual(englishInboundQueries(""), []);
  assert.ok(englishInboundQueries("Seoul").includes("where to stay in Seoul"));
  assert.equal(isInboundTravelSuggestion("hotel near Seoul Station", "Seoul"), true);
  assert.equal(isInboundTravelSuggestion("Busan hotels", "Seoul"), false);
  assert.equal(isInboundTravelSuggestion("Seoul population", "Seoul"), false);
  assert.equal(isInboundTravelSuggestion("north korea tours", "South Korea"), false);
});

test("only actual travel shopping clicks are emitted and never count as monthly demand", () => {
  const terms = shoppingTravelKeywords("나트랑", "알마 리조트", false);
  assert.equal(terms.length, 5);
  assert.ok(terms.includes("나트랑 알마 리조트 숙박"));
  const signal = parseShoppingTravelClicks({ results: [
    { title: terms[0], keyword: [terms[0]], data: [{ ratio: 8 }] },
    { title: terms[1], keyword: [terms[1]], data: [{ ratio: 0 }, { ratio: "8" }, { ratio: 101 }] },
    { title: "다른 여행지", keyword: ["다른 여행지"], data: [{ ratio: 100 }] },
  ]}, terms);
  assert.deepEqual(signal, [{ keyword: terms[0], provider: "naver-shopping" }]);
  assert.equal(monthlySearch({...signal[0],pc:10,mobile:20}), undefined);
  const candidate = {id:"hotel", keyword: terms[0], title:"객실 예약", source: {url:"https://example.com/rooms"}};
  const review = {reviews:[{id:"hotel",accept:true,reason:"test",decisionKey:"room",articleKey:"room",articleScope:"standalone",blogSampleIds:[]}]};
  assert.equal(acceptTopicReviews([candidate],review,signal,[],{requireSeriesReview:true})[0].review.demand, "research");
  assert.equal(parseShoppingTravelClicks({ error: {} }, terms), undefined);
});
