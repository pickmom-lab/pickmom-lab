import assert from "node:assert/strict";
import { test } from "node:test";
import { audiencePlanningBrief, buildAudienceSearchSubjects, buildAudienceTopicCandidates } from "../src/app/travel-series/travel-audience-policy.ts";

const trip = (travelers, extra = {}) => ({ region:"나트랑", season:"1월", hotel:"", travelers, details:"", ...extra });

test("family, large group and couple get distinct decision questions and search seeds", () => {
  const groups = [["아이랑"], ["대가족"], ["커플"]];
  const candidates = groups.map(group => buildAudienceTopicCandidates(trip(group)));
  const titles = candidates.map(items => items.map(item => item.title).join(" "));
  assert.match(titles[0], /아동|아이|4인/);
  assert.match(titles[1], /풀빌라|커넥팅|대가족/);
  assert.match(titles[2], /프라이버시|커플/);
  assert.doesNotMatch(titles[2], /아동|4인 가족|키즈/);
  assert.equal(new Set(candidates.flatMap(items => items.map(item => item.id))).size, 9);
  for (const group of groups) assert.equal(buildAudienceTopicCandidates(trip(group)).length, 3);
  assert.notDeepEqual(buildAudienceSearchSubjects(trip(groups[0])), buildAudienceSearchSubjects(trip(groups[2])));
});

test("seasonal discovery and user-supplied interests are preserved without claiming popularity", () => {
  const query = buildAudienceSearchSubjects(trip(["커플"]), ["골프"]);
  assert.equal(query[0], "골프");
  assert.ok(query.includes("1월 축제 행사"));
  assert.ok(query.some(value => value.includes("커플")));
  assert.ok(query.length <= 6);
  assert.match(audiencePlanningBrief(trip(["커플"])), /검색 제안은 검색량이 아니/);
  assert.match(audiencePlanningBrief(trip([])), /독자 미정/);
  assert.equal(buildAudienceTopicCandidates(trip([])).length, 0);
  assert.ok(buildAudienceTopicCandidates(trip(["대가족"])).every(item => item.note.includes("검색 검증 전")));
});

test("named hotel scope and stable IDs do not invent specific comparison entities", () => {
  const selected = trip(["아이랑"], { hotel:"테스트 리조트" });
  const items = buildAudienceTopicCandidates(selected);
  assert.ok(items.every(item => item.title.startsWith("테스트 리조트")));
  assert.ok(items.every(item => item.note.includes("확인 전 단정하지")));
  assert.ok(!buildAudienceSearchSubjects(selected).some(value => value.includes("축제")));
  assert.deepEqual(items.map(item => item.id), buildAudienceTopicCandidates(selected).map(item => item.id));
});
