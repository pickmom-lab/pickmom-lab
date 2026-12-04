export const kinds = ["예약형", "정보형", "비교형"] as const;
export type Kind = typeof kinds[number];
export type Mix = Record<Kind, number>;
export const defaultMix: Mix = { 예약형: 3, 정보형: 3, 비교형: 2 };
export const companions = ["아이랑", "부모님이랑", "대가족", "커플", "성인 3인 이상"] as const;
export type Companion = typeof companions[number];

export const partyComposition: Record<Companion, { adults: number; children: number }> = {
  아이랑: { adults: 2, children: 2 },
  부모님이랑: { adults: 4, children: 2 },
  대가족: { adults: 6, children: 2 },
  커플: { adults: 2, children: 0 },
  "성인 3인 이상": { adults: 3, children: 0 },
};

export function partyCountLabel(member: Companion) {
  const { adults, children } = partyComposition[member];
  return `성인 ${adults}명${children ? ` · 아이 ${children}명` : ""}`;
}

export function partyName(member: Companion) {
  return member === "성인 3인 이상" ? "성인 3명 이상" : member;
}

export type Trip = {
  region: string;
  season: string;
  travelers: Companion[];
  hotel: string;
  details: string;
};

export function buildPartyRoomTopics(trip: Trip) {
  const stay = trip.hotel || trip.region;
  return trip.travelers.flatMap(member => {
    const { adults, children } = partyComposition[member];
    if (adults === 2 && children === 0) return [];
    const total = adults + children;
    const party = children ? `${total}인 가족` : `성인 ${adults}명`;
    const group = partyCountLabel(member);
    const isLargeParty = adults >= 4;
    const bedOptions = isLargeParty ? "대형 스위트 또는 풀빌라와 객실 여러 개" : "트리플룸과 엑스트라베드";
    const topic = (suffix: string, kind: Kind, title: string, keyword: string, note: string) => ({
      id: `party-${adults}-${children}-${suffix}`, kind, title, keyword, note,
      stage: "숙소 예약", status: "예정" as const,
    });
    const capacity = topic("capacity", "예약형", `${stay} ${party} 객실 정원과 침대 조건`,
      `${stay} ${group.replace(" · ", " ")} 객실 정원 ${children ? "아동 나이 추가 침대" : "트리플룸 엑스트라베드"}`,
      `${group}은 여행 일행 기준이에요. 상품별 최대 정원, 성인과 아동 제한, 아동 나이, 실제 침대 수와 추가 침대 요금을 확인하세요.`);
    if (adults === 2) return [capacity];
    return [capacity, topic("compare", "비교형", `${stay} ${party} ${bedOptions} 비교`,
      `${stay} ${party} ${isLargeParty ? "풀빌라 스위트 복수 객실" : "트리플룸 엑스트라베드 트윈룸"} 비교`,
      `${group} 기준으로 같은 날짜의 총액, 침실·욕실과 침대 수, 취소 조건을 비교하세요. ${isLargeParty ? "복수 객실이면 객실 간 거리와 커넥팅 보장 여부도 확인하세요." : "트윈룸에 추가 침대를 넣어도 성인 3명 투숙이 허용되는지 확인하세요."}`)];
  });
}

export type PlannedTopic = {
  id: string;
  title: string;
  kind: Kind;
  stage: string;
  status: "예정";
  note: string;
  generated: true;
};

const stages = ["여행 시기·예산", "항공·이동", "숙소 선택", "숙소 예약", "일정·현지 체험", "출발 준비"] as const;
const partyLabels: Record<Companion, string> = {
  "아이랑": "아이 동반", "부모님이랑": "부모님 동반", "대가족": "대가족", "커플": "커플", "성인 3인 이상": "성인 3인 이상",
};

const detailRules = [
  { pattern: /[46]\s*인|객실|\d\s*인|침대|스위트|풀빌라|정원/, title: "객실 정원과 침대 구성", note: "이용 인원, 성인·아동 구분, 침대와 추가 침구 조건" },
  { pattern: /조식|라운지|식사|식당/, title: "조식과 식사", note: "운영 시간, 요금 포함 범위와 아동 조건" },
  { pattern: /수영장|워터파크|키즈\s*(?:클럽|프로그램)|물놀이/, title: "수영장과 가족 시설", note: "이용 시간, 연령 제한, 보호자 동반 규정" },
  { pattern: /골프|라운딩|티타임/, title: "골프와 라운딩", note: "티타임, 이동 시간과 그린피·카트비 등 포함 조건" },
  { pattern: /픽업|셔틀|공항|이동/, title: "공항 픽업과 이동", note: "인원, 짐, 이동 시간과 편도·왕복 요금 조건" },
  { pattern: /스파|마사지|투어|액티비티|관광/, title: "현지 체험", note: "운영 일정, 이용 조건과 예약 변경 정책" },
];

export function buildTravelPlan(trip: Trip, mix: Mix, excludedIds: ReadonlySet<string> = new Set()): PlannedTopic[] {
  const region = trip.region.trim();
  const stay = trip.hotel.trim() || region + " 숙소";
  const party = trip.travelers.map((item) => partyLabels[item]).join("·");
  const travel = [region, trip.season.trim(), party].filter(Boolean).join(" ");
  const details = trip.details.trim();
  const subjects = detailRules.filter((rule) => rule.pattern.test(details));
  const roomSizes = [...new Set([...details.matchAll(/(?:^|[^\d])([1-9]\d?)\s*인(?!원)/g)].map((match) => match[1] + "인"))];
  const roomTitle = roomSizes.length > 1 ? roomSizes.join("·") + " 일행 기준 객실 선택" : "객실과 요금제 선택";
  const detailTitles = subjects.map((item) => item.title);
  const detailFocus = detailTitles.slice(0, 2).join("·");
  const hasRoom = subjects.some((rule) => rule === detailRules[0]);
  const roomBooking = hasRoom ? "인원·침대 조건과 예약 전 확인할 점" : "객실 요금과 취소 조건 확인";
  const tripNotes = [trip.season && "여행 시기 " + trip.season, party && "구성원 " + trip.travelers.map(partyCountLabel).join(" / "), trip.hotel && "호텔 " + trip.hotel].filter(Boolean).join(" · ");
  const evidence = (note: string, detailed = false) => [note, tripNotes, detailed && details && "입력한 메모(확인 전)\n" + details].filter(Boolean).join("\n\n");
  type Seed = { kind: Kind; step: number; priority: number; title: string; note: string };
  const pool: Seed[] = [];
  function add(kind: Kind, step: number, title: string, note: string, detailed = false) {
    pool.push({ kind, step, priority: pool.filter((item) => item.kind === kind).length, title, note: evidence(note, detailed) });
  }

  add("정보형", 0, travel + " 여행 시기와 예산 짜는 법", "날씨, 성수기, 가족 구성에 맞는 일수와 예산 범위 확인");
  add("정보형", 4, travel + (detailFocus ? " " + detailFocus + " 여행 일정에 넣는 법" : " 일정과 현지 이용 조건"), subjects.map((item) => item.note).join(" · ") || "메모의 관심사, 운영 시간과 이동 동선 확인", true);
  add("정보형", 5, travel + " 출발 전 준비물과 확인 사항", "동행 구성에 필요한 서류, 준비물 및 예약 확인");
  add("정보형", 1, region + " 공항에서 숙소까지 이동 순서", "도착 시간, 환승, 수하물과 이동 경로 확인");
  add("정보형", 2, stay + " 객실과 시설 이용 안내", "공식 객실명과 이용 규정 대조", true);
  add("정보형", 4, travel + " 하루 여유 일정 짜는 법", "혼잡 시간대와 대안 일정 조사");
  add("비교형", 2, stay + " " + roomTitle, "같은 투숙일과 인원으로 객실과 포함 조건 비교. 기재 인원은 실제 객실 정원이 아님.", true);
  add("비교형", 1, region + " 직항 시간대와 공항 이동편 비교", "도착 시간, 수하물, 동행의 이동 부담 비교");
  add("비교형", 3, stay + " 조식 포함과 불포함 요금제 비교", "동일 날짜, 동일 객실, 동일 인원의 총액 비교");
  add("비교형", 0, region + " 여행 시기별 일정과 예산 비교", "여행 시기별 일정과 변동 비용 비교");
  add("비교형", 4, region + " 자유 일정과 현지 체험 예약 비교", "일정 유연성, 이동 시간, 포함 사항 확인", true);
  add("비교형", 5, region + " 와이파이와 이심 비교", "기기 호환성, 동행의 데이터 사용량과 이용 기간 확인");
  add("예약형", 1, region + " 항공권 예약 전 인원과 수하물 확인", "성인·아동 운임, 수하물과 변경 조건 확인");
  add("예약형", 3, stay + " " + roomBooking, "공식 객실명·OTA 상품명, 인원·아동 조건, 총액·통화·취소 규정 확인", true);
  add("예약형", 4, region + (detailTitles.includes("골프와 라운딩") ? " 골프 티타임 예약 전 확인할 조건" : " 공항 이동과 현지 체험 예약 체크리스트"), "실제 운영사와 예약 조건, 날짜 및 인원별 견적 확인", true);
  add("예약형", 3, stay + " 조식과 추가 침대 옵션 예약", "조식 대상, 침대 제공 여부와 추가 요금 확인", true);
  add("예약형", 1, region + " 공항 픽업 예약 조건과 이용 순서", "미팅 장소와 차량·수하물 수용 조건 대조");
  add("예약형", 5, region + " 출국 전 이심과 데이터 예약 체크", "단말 호환성, 이용 시작 시점과 사용 기간 확인");

  const selected: Mix = { 예약형: 0, 정보형: 0, 비교형: 0 };
  return pool.filter((item) => {
    if (excludedIds.has("plan-" + item.kind + "-" + item.priority) || selected[item.kind] >= mix[item.kind]) return false;
    selected[item.kind] += 1;
    return true;
  })
    .sort((a, b) => a.step - b.step || a.priority - b.priority)
    .map((item): PlannedTopic => ({ id: "plan-" + item.kind + "-" + item.priority, title: item.title, kind: item.kind,
      stage: stages[item.step], status: "예정", note: item.note, generated: true }));
}
