import type { Kind, Mix } from "./travel-plan";

export const editorialTitleRules = [
  "지역과 정확한 숙소·상품명, 실제 검색 목적을 중심으로 한 편의 완성된 기사를 기획하세요. 정보형에는 여행 방식·지역·일정·시즌 등 실용적인 검색 목적도 포함합니다.",
  "예약유도형은 실제 숙소·투어·여행상품을 고르는 손님을 위한 글입니다. 독자에게 필요한 객실·침대·정원·전망·조식·총액·취소 조건을 하나의 기사로 묶고, 독립적인 검색 목적이 있는 경우에만 분리하세요.",
  "객실은 방 이름과 구성원, 패스는 포함된 식사·시설, 투어는 출발 장소·셔틀과 이용 나이, 렌터카는 인수·반납 시점을 먼저 확인하세요.",
  "비교형은 실제 두 대안과 같은 비교 기준을 제시하고, 정보형은 이동·운영·동반 제한의 구체적인 질문에 답하세요.",
  "혜택, 가격, 할인은 운영사나 판매처에서 확인된 사실만 사용하세요. 미확인 항목은 확인 조건으로 쓰고 실제 경험 또는 인기도로 바꾸지 마세요.",
  "같은 장소는 핵심 검색 목적이 동일하면 한 기사로 묶고, 매진 대안·별도 요금제처럼 독립적인 검색 의도와 충분한 별도 근거가 있을 때만 분리하세요.",
  "장소명만 갈아 끼울 수 있는 제목보다 실제 선택을 바꾸는 상황을 고르세요. 후보에는 예약 실패 후 대안, 일행마다 다른 조건, 두 시설에 적용되는 한 장의 입장권, 일정이 틀어졌을 때의 대체 동선을 섞으세요.",
  "일반적인 '추천·후기·준비물' 반복을 피하고 참고 제목은 문장 구조만 활용하세요.",
];

const kinds: Kind[] = ["예약형", "정보형", "비교형"];
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function editorialTargets(count: number, mix: Mix): Mix {
  const weight = kinds.reduce((total, kind) => total + mix[kind], 0);
  if (weight <= 0) return { 예약형: 0, 정보형: 0, 비교형: 0 };
  const requested = kinds.map(kind => ({ kind, exact: count * mix[kind] / weight }));
  const target = Object.fromEntries(requested.map(({ kind, exact }) => [kind, Math.floor(exact)])) as Mix;
  const rest = count - Object.values(target).reduce((total, value) => total + value, 0);
  requested.sort((a, b) => (b.exact % 1) - (a.exact % 1)).slice(0, rest).forEach(({ kind }) => target[kind]++);
  return target;
}

type Candidate = {
  id: string; kind: Kind; title: string; keyword?: string; status: string; stage?: number;
  search?: { keyword: string }; evidence?: readonly unknown[]; owner: { id: string };
};

export function selectEditorialBatch<T extends Candidate>(candidates: T[], mix: Mix, count = 30) {
  const targets = editorialTargets(count, mix);
  const score = (item: Candidate) => Number(item.status === "작성 예정") * 6 + Number(Boolean(item.search)) * 3 + Number(Boolean(item.evidence?.length)) * 2;
  const keys = (item: Candidate) => [normalize(item.title), normalize(item.search?.keyword || item.keyword || "")].filter(Boolean);
  const completed = new Set(candidates.filter(item => item.status === "발행 완료").flatMap(keys));
  const seen = new Set(completed);
  const selected: T[] = [];
  const picked: Mix = { 예약형: 0, 정보형: 0, 비교형: 0 };
  for (const kind of kinds) {
    const groups = new Map<string, T[]>();
    for (const item of candidates.filter(item => item.kind === kind && item.status !== "발행 완료").sort((a, b) => score(b) - score(a))) {
      const queue = groups.get(item.owner.id) ?? [];
      queue.push(item);
      groups.set(item.owner.id, queue);
    }
    while (groups.size && picked[kind] < targets[kind]) {
      for (const [owner, queue] of groups) {
        if (picked[kind] >= targets[kind]) break;
        while (queue.length) {
          const item = queue.shift()!;
          const itemKeys = keys(item);
          if (!itemKeys.length || itemKeys.some(key => seen.has(key))) continue;
          itemKeys.forEach(key => seen.add(key));
          selected.push(item);
          picked[kind]++;
          break;
        }
        if (!queue.length) groups.delete(owner);
      }
    }
  }
  return { topics: selected.sort((a, b) => (a.stage ?? 7) - (b.stage ?? 7)), targets, picked };
}
