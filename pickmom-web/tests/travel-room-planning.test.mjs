import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

// Compile the UI module in memory so its pure planning functions can run in Node.
const source = readFileSync(new URL("../src/app/components/travel-room-evidence.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const module = { exports: {} };
new Function("module", "exports", "require", compiled)(module, module.exports, createRequire(import.meta.url));
const { roomTopics, describeRooms } = module.exports;

test("Alma candidates yield distinct reservation, comparison, and information topics", () => {
  const four = { id: "four", label: "4인", features: "침대 구성 확인", experience: "개인 경험", official: "", booking: "", affiliate: "" };
  const six = { ...four, id: "six", label: "6인", features: "침실 구성 확인", affiliate: "상품 후보" };
  const rooms = [four, six, { ...four, id: "duplicate", label: "４ 인" }];
  const topics = roomTopics("나트랑 알마 리조트", rooms);
  assert.deepEqual(topics.map(({ group }) => group), ["reservation", "reservation", "comparison", "information"]);
  assert.equal(topics[1].roomId, "six");
  assert.equal(topics[1].affiliate, "상품 후보");
  assert.match(topics[2].title, /4인|４ 인/);
  assert.match(topics[2].title, /6인/);
  assert.match(describeRooms([four, six]), /공식 정원 아님/);
  assert.doesNotMatch(describeRooms([four, six]), /개인 경험|최저가|검색량/);
  assert.deepEqual(roomTopics("나트랑 알마 리조트", [{ ...six, label: "" }]), []);
});
