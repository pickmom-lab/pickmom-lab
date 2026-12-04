import type { Kind, Mix } from "./travel-plan";

export const editorialTitleRules = [
  "지역과 정확한 숙소·객실·상품명으로 대상을 잡고, 독자가 예약 전에 확인하려는 질문을 한 편에 하나씩 배정하세요.",
  "예약형은 객실 정원, 패스 포함 사항, 체크아웃 옵션, 입장권·픽업 시간, 총액·취소 조건 등 예약 결정을 바꾸는 구체적인 조건을 제목에 넣으세요.",
  "객실은 방 이름과 구성원, 패스는 포함된 식사·시설, 투어는 출발 장소·셔틀과 이용 나이, 렌터카는 인수·반납 시점을 먼저 확인하세요.",
  "비교형은 실제 두 대안과 같은 비교 기준을 제시하고, 정보형은 이동·운영·동반 제한의 구체적인 질문에 답하세요.",
  "혜택, 가격, 할인은 운영사나 판매처에서 확인된 사실만 사용하세요. 미확인 항목은 확인 조건으로 쓰고 실제 경험 또는 인기도로 바꾸지 마세요.",
  "제목만 바꾼 동일 질문과 일반적인 '추천·후기·준비물' 반복을 피하세요. 참고 제목은 문장 구조만 활용하세요.",
];

export const editorialReferences = [
  { id: "dongi0508", scope: "카테고리 49", count: 3833, url: "https://blog.naver.com/PostList.nhn?blogId=dongi0508&categoryNo=49&parentCategoryNo=49" },
  { id: "trip-mom", scope: "공개 글", count: 909, url: "https://blog.naver.com/trip-mom" },
  { id: "foxyland96", scope: "공개 글", count: 2154, url: "https://m.blog.naver.com/PostList.naver?blogId=foxyland96&tab=1" },
  { id: "mojji486_", scope: "공개 글", count: 2385, url: "https://blog.naver.com/mojji486_" },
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
