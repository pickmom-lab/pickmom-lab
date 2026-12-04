import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyTravelEvidence, travelDraftIssues, travelEvidenceIssues, travelWritingPrompt } from "../src/app/components/travel-writing.ts";

const alma = {
  contentId: "nha-trang/alma",
  group: "reservation",
  brief: "알마리조트 4인 가족 예약. 사용자 기억: Ocean Suite 1 Bedroom. 성인 2명과 아이 2명(4세, 7세).",
  related: [{ id: "comparison", title: "깜란 가족 리조트 비교" }],
};

test("Alma Resort keeps missing payment and room mapping unverified", () => {
  const prompt = travelWritingPrompt(alma, emptyTravelEvidence);
  assert.match(prompt, /과거 실제 결제 증빙: 없음/);
  assert.match(prompt, /공식명, OTA 상품명, 실제 이용 명칭을 별도로 표시/);
  assert.match(prompt, /성인 2명과 아이 2명/);
  assert.match(prompt, /제휴 링크 없음/);
  assert.ok(travelEvidenceIssues(alma, emptyTravelEvidence).length);
  assert.ok(travelEvidenceIssues(alma, { ...emptyTravelEvidence, structure: "price" }).some((issue) => issue.includes("가격 우선")));
});

test("checked source supports a draft with no historical payment", () => {
  const evidence = { ...emptyTravelEvidence, officialUrl: "https://example.com/alma-fixture", officialFacts: "테스트용 자료", checkedOn: "2026-12-04" };
  assert.deepEqual(travelEvidenceIssues(alma, evidence), []);
  assert.deepEqual(travelDraftIssues("알마리조트 가족 객실 예약 조건", "공식 안내에서 확인했어요. " + evidence.officialUrl, evidence), []);
  assert.ok(travelDraftIssues("알마리조트 | 예약", "[직접 확인 필요] https://unknown.example/room", evidence).length >= 3);
});

test("unsafe links and incomplete sources require review", () => {
  const evidence = { ...emptyTravelEvidence, officialUrl: "https://example.com", affiliateUrl: "javascript:alert(1)" };
  assert.ok(travelEvidenceIssues(alma, evidence).some((issue) => issue.includes("제휴 링크")));
  assert.ok(travelEvidenceIssues(alma, evidence).some((issue) => issue.includes("공식 자료 URL")));
});
