import type { Companion, Kind, Trip } from "./travel-plan";

/** Discovery seeds, not measured search demand or confirmed products. */
type Question = { id: string; kind: Kind; title: string; keyword: string; criteria: string };
type Profile = { label: string; seeds: string[]; focus: string; questions: Question[] };
const profiles: Record<Companion, Profile> = {
  "아이랑": {
    label: "아이 동반 가족", seeds: ["4인 가족 객실", "아동 조식 추가요금", "아이와 체험", "키즈클럽 워터파크"],
    focus: "실제 성인·아동 나이별 투숙 가능 여부, 침대, 아동 조식·추가 요금, 연령 제한, 아이와 이동",
    questions: [
      { id:"family-room", kind:"비교형", title:"4인 가족 객실 선택, 한 객실과 분리 객실 비교", keyword:"4인 가족 객실 비교", criteria:"성인·아동 나이, 실제 정원, 침대·총액·객실 간 거리" },
      { id:"family-breakfast", kind:"예약형", title:"아이 동반 조식 포함 요금과 추가 비용", keyword:"아동 조식 추가요금", criteria:"성인·아동별 조식 포함 및 추가 요금, 나이 기준" },
      { id:"family-facilities", kind:"정보형", title:"아이와 물놀이·체험 시설 이용 전 확인할 연령과 운영 조건", keyword:"아이와 체험 연령", criteria:"실재하는 시설명, 운영일, 나이·신장·보호자 조건" },
    ],
  },
  "대가족": {
    label:"대가족", seeds:["대가족 풀빌라", "다인 숙소 커넥팅룸", "대가족 공항 픽업", "대가족 단독투어"],
    focus:"실제 일행 수, 독립 침실·욕실, 공용 공간, 커넥팅 보장 여부, 복수 객실 총액, 차량·짐 정원",
    questions:[
      { id:"large-layout", kind:"비교형", title:"대가족 풀빌라·다객실 숙박의 침실과 욕실 비교", keyword:"대가족 풀빌라 다객실 비교", criteria:"일행 수, 침실·욕실, 침대·공용 공간, 동일 날짜 전체 총액" },
      { id:"large-connecting", kind:"예약형", title:"대가족 객실 여러 개 예약할 때 커넥팅과 객실 거리", keyword:"대가족 커넥팅룸 예약", criteria:"커넥팅 확정 여부, 인원별 정원, 객실 배정, 실제 총액" },
      { id:"large-transport", kind:"정보형", title:"대가족 이동 차량과 짐 수용 조건", keyword:"대가족 차량 캐리어", criteria:"실제 인원·짐, 차량별 수용량, 이동·픽업 비용" },
    ],
  },
  "커플": {
    label:"커플", seeds:["커플 숙소 오션뷰", "커플 휴양 프라이빗", "커플 스파", "선셋 레스토랑"],
    focus:"2인 실제 요금, 객실 전망·프라이버시, 조용한 휴양, 스파·식사, 도보 접근과 야간 이동",
    questions:[
      { id:"couple-view", kind:"비교형", title:"커플 숙소 객실 전망과 프라이버시 비교", keyword:"커플 숙소 오션뷰 객실 비교", criteria:"실제 객실명, 전망·침대, 프라이버시, 2인 총액" },
      { id:"couple-relax", kind:"예약형", title:"커플 휴양 객실과 식사·스파 포함 조건", keyword:"커플 휴양 스파 식사 패키지", criteria:"실제로 판매되는 객실·패키지, 포함 인원과 이용 시간" },
      { id:"couple-evening", kind:"정보형", title:"커플 저녁 일정과 전망 좋은 식사 장소 이동", keyword:"커플 선셋 레스토랑", criteria:"실제 장소, 운영 시간, 일몰과 도보·귀가 동선" },
    ],
  },
  "부모님이랑": {
    label:"부모님 동반", seeds:["부모님 여행 숙소 위치", "부모님 여행 엘리베이터", "부모님 단독투어", "부모님 여행 식사"],
    focus:"보행·계단·엘리베이터, 식사, 이동 피로, 휴식, 일행별 객실과 전체 비용",
    questions:[
      { id:"parents-access", kind:"비교형", title:"부모님 동반 숙소 위치와 이동 편의성 비교", keyword:"부모님 여행 숙소 엘리베이터", criteria:"엘리베이터·계단, 식당·로비 거리, 차량·보행 동선" },
      { id:"parents-room", kind:"예약형", title:"부모님 동반 객실 분리와 식사 포함 조건", keyword:"부모님 동반 객실 조식", criteria:"실제 일행 수, 독립 침실·욕실, 조식·총액" },
      { id:"parents-rest", kind:"정보형", title:"부모님과 무리하지 않는 관광·휴식 일정", keyword:"부모님 여행 휴식 이동", criteria:"실제 명소, 보행 시간, 휴식 장소, 차량 이동" },
    ],
  },
  "성인 3인 이상": {
    label:"성인 3인 이상", seeds:["성인 3인 객실", "트리플룸 엑스트라베드", "성인 3인 숙박 총액", "성인 단독투어"],
    focus:"아동 정원이 아닌 성인 정원, 실제 침대, 추가 침대 허용, 복수 객실·추가요금",
    questions:[
      { id:"adult-bed", kind:"비교형", title:"성인 3명 트리플룸과 추가 침대·복수 객실 비교", keyword:"성인 3인 트리플룸 비교", criteria:"성인 정원, 침대 수, 추가 침대 허용, 동일 날짜 총액" },
      { id:"adult-cost", kind:"예약형", title:"성인 3인 객실 예약 추가 요금과 조식 인원", keyword:"성인 3인 객실 추가요금", criteria:"성인 3인 예약 가능 여부, 추가 요금, 조식 인원" },
      { id:"adult-transport", kind:"정보형", title:"성인 일행 공항 이동과 캐리어 수용 조건", keyword:"성인 3인 공항 픽업", criteria:"실제 일행 수, 짐, 차량 및 이동 비용" },
    ],
  },
};

export function buildAudienceSearchSubjects(trip: Trip, explicit: string[] = []): string[] {
  const audience = trip.travelers.flatMap(member => profiles[member].seeds);
  const seasonal = !trip.hotel.trim() && trip.season.trim()
    ? [trip.season.trim() + " 축제 행사", trip.season.trim() + " 가볼만한 곳"] : [];
  // Explicit interests are retained first; reserve room for season and audience discovery.
  return [...new Set([...explicit, ...seasonal, ...audience])].slice(0, 6);
}

export function audiencePlanningBrief(trip: Trip): string {
  const rules = trip.travelers.map(member => profiles[member].label + ": " + profiles[member].focus).join(" / ");
  return [
    rules ? "독자 유형별 독립 글감 판단 기준: " + rules : "독자 미정: 특정 가족 구성으로 단정하지 말고 여행지 일반 검색 질문을 조사하세요.",
    "구성원이 달라지면 제목만 바꾸지 말고 검색 질문, 비교 대안, 필수 조사 항목을 다시 결정하세요.",
    "여행 월의 축제·행사 및 여행지에서 검색 근거가 확인되는 특화 활동은 메모에 없어도 별도 발견 후보로 조사하세요. 검색 제안은 검색량이 아니며 존재·운영 여부는 출처로 확인하세요.",
    "실제 검색·출처가 부족하면 글감 수를 억지로 채우거나 비교 대상·상품을 만들어내지 마세요."
  ].join("\n");
}

export function buildAudienceTopicCandidates(trip: Trip) {
  const stay = trip.hotel.trim() || trip.region.trim();
  return trip.travelers.flatMap(member => profiles[member].questions.map(question => ({
    id: "audience-" + question.id,
    kind: question.kind,
    title: stay + " " + question.title,
    keyword: stay + " " + question.keyword,
    stage: question.id.endsWith("transport") || question.id.endsWith("evening") || question.id.endsWith("rest") || question.id.endsWith("facilities") ? "현지 여행" : "숙소 예약",
    note: "검색 검증 전 기획 후보 · 필수 조사: " + question.criteria + ". 실제 상품·시설·검색량은 확인 전 단정하지 마세요.",
    status: "예정" as const,
    generated: true as const,
  })));
}
