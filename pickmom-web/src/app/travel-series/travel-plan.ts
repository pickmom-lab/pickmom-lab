import type { TravelTrendSeed } from "./travel-trend-seed";

export const kinds = ["예약형", "정보형", "비교형"] as const;
export type Kind = typeof kinds[number];
export const travelKindLabel = (kind: Kind) => kind === "예약형" ? "예약유도형" : kind;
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
  routeOrigin?: string;
  itinerary?: string[];
  travelers: Companion[];
  hotel: string;
  details: string;
  trend?: TravelTrendSeed;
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

export function buildMonthDecisionTopics(trip: Trip) {
  const month = trip.season.trim();
  if (!/^(?:[1-9]|1[0-2])월$/.test(month)) return [];

  const destination = trip.region.trim() + " " + month;
  const seeds: [string, string, string, string, string][] = [
    ["daylight", "여행지 결정", destination + " 야외 일정, 비와 해 지는 시간에 맞춰 어디부터 갈까",
      destination + " 강수 일몰 야외 일정", "평년 강수와 여행일 예보를 구분하고, 일몰 전에 갈 장소와 비가 올 때 갈 실내 장소를 확인하세요."],
    ["stay", "숙소 예약", destination + " 숙소 예약, 여행일별 최소 숙박일과 무료 취소 마감",
      destination + " 숙소 최소 숙박일 무료 취소 마감", "공휴일이나 행사와 겹치는지 보고, 같은 객실의 여행일별 최소 숙박일과 취소 조건을 확인하세요."],
    ["transport", "일정과 예산", destination + " 지역 간 이동, 첫차·막차와 짐 맡기는 시간으로 일정 짜기",
      destination + " 이동 첫차 막차 짐 보관", "해당 월 운영 시간표와 일행의 짐 조건을 확인하고, 체크아웃부터 체크인까지 이동 시간을 계산하세요."],
  ];
  if (/바르셀로나|barcelona/i.test(trip.region) && /마요르카|mallorca/i.test(trip.details)) {
    seeds[2] = ["transport", "일정과 예산", destination + " 마요르카 이동, 항공편과 페리 중 숙소에 일찍 도착하는 방법",
      destination + " 마요르카 항공편 페리 운항 시간 이동", "선택한 날짜에 운항하는 편을 확인하고 공항·항구 접근, 수하물 마감, 도착 후 렌터카 영업시간까지 계산하세요."];
  }
  if (/웨딩|스냅|촬영/.test(trip.details)) {
    seeds.push(["photo", "현지 액티비티", destination + " 웨딩 스냅, 일몰에 맞춘 촬영 시작 시간과 우천 대안",
      destination + " 웨딩 스냅 일몰 촬영 우천", "장소별 일몰 시각, 촬영 허가와 이동 시간, 비나 강풍 시 일정 변경 조건을 확인하세요."]);
  }
  if (/렌[트터]\s*카|렌탈 차량/.test(trip.details)) {
    seeds.push(["rental", "현지 여행", destination + " 렌터카, 도착 시간에 맞는 인수와 영업시간 외 반납 조건",
      destination + " 렌터카 도착 인수 반납 영업시간", "도착일 영업시간, 영업시간 외 인수·반납 추가 요금, 숙소와 관광지 주차 조건을 확인하세요."]);
  }
  if (/골프|라운딩|티타임/.test(trip.details)) {
    seeds.push(["golf", "현지 액티비티", destination + " 골프 라운딩, 마지막 티타임과 우천 변경 조건",
      destination + " 골프 티타임 일몰 우천", "골프장별 예약 가능 시각과 해 지는 시간, 우천 취소·변경 기준을 확인하세요."]);
  }
  return seeds.map(([id, stage, title, keyword, note]) => ({
    id: "month-" + id, stage, title, keyword, note, reviewFocus: note,
    kind: "정보형" as const, status: "예정" as const, generated: true as const,
  }));
}

export function buildTravelDecisionTopics(trip: Trip) {
  const region = trip.region.trim();
  const stay = trip.hotel.trim() || region + " 숙소";
  const party = trip.travelers[0];
  const people = party ? partyCountLabel(party).replace(" · ", " ") : "여행 인원";
  const activity = /골프|라운딩|티타임/.test(trip.details) ? "골프 라운딩"
    : /키즈\s*(?:클럽|프로그램)|어린이\s*프로그램/.test(trip.details) ? "키즈 프로그램"
    : /스노클|호핑|다이빙/.test(trip.details) ? "해양 체험"
    : /스파|마사지/.test(trip.details) ? "스파" : "현지 체험";
  const seeds: [string, Kind, string, string, string, string][] = [
    ["base-radius", "정보형", "여행지 결정", `${region} 숙소를 고르기 전 가족이 하루에 움직일 수 있는 범위`, `${region} 가족여행 숙박 거점 이동시간`, "공항·첫 숙소·관심 장소를 지도에 놓고 실제 이동 거리와 환승을 확인하세요."],
    ["split-stay", "비교형", "여행지 결정", `${region} 한 숙소 연박과 두 지역 나눠 묵기 비교`, `${region} 연박 분할 숙박 비교`, "숙소 변경에 드는 이동 시간과 체크인 전후의 공백을 일정별로 비교하세요."],
    ["fixed-cost", "정보형", "일정과 예산", `${region} 여행 예산에서 현지 결제를 따로 빼두는 법`, `${region} 여행 현지결제 예산`, "숙박·이동·체험의 선결제와 도착 후 결제를 표로 나눠 환율과 카드 수수료를 확인하세요."],
    ["last-day", "정보형", "일정과 예산", `${region} 귀국일 체크아웃과 공항 이동 사이 빈 시간 쓰는 법`, `${region} 귀국날 체크아웃 반나절 일정`, "짐 보관과 이동 마감 시간으로 활동에 쓸 수 있는 시간을 계산하세요."],
    ["night-arrival", "비교형", "일정과 예산", `${region} 늦게 도착할 때 첫날 공항 근처와 최종 숙소 중 어디가 편할까`, `${region} 밤 도착 공항 근처 숙소 비교`, "숙박료 외에 자정 이후 교통편과 다음 날 짐 이동 부담을 확인하세요."],
    ["arrival-window", "정보형", "항공권", `${region} 첫 비행편을 예약하기 전 숙소 체크인에 맞는 도착 시간`, `${region} 항공권 도착 시간 체크인`, "도착 예정 시각에 입국 심사와 수하물 찾는 시간, 숙소 이동을 더해 비교하세요."],
    ["baggage-rule", "정보형", "항공권", `${region} 항공권을 고를 때 ${people} 수하물과 좌석 추가 요금 확인`, `${region} 항공권 가족 수하물 좌석 추가 요금`, "항공사별 실제 운임과 성인·아동 수하물, 좌석 선택 비용을 같은 조건에서 비교하세요."],
    ["flight-type", "정보형", "항공권", `${region} 직항이 있을 때 경유편과 총 이동시간 비교`, `${region} 직항 경유 환승 시간 비교`, "해당 날짜에 실제 운항하는 노선만 놓고 대기와 짐 재수속 여부를 비교하세요."],
    ["ticket-proof", "정보형", "항공권", `${region} 가족 항공권 결제 전에 여권 이름과 생년월일 대조하기`, `${region} 항공권 영문 이름 가족 예약 확인`, "여권 표기, 아동 생년월일과 이용 항공사의 정보 변경 조건을 확인하세요."],
    ["breakfast", "예약형", "숙소 예약", `${stay} 조식 포함 요금제를 예약할 때 식사 인원 확인`, `${stay} 조식 포함 인원 아동 요금`, "조식을 누구까지 포함하는지와 아동 추가 결제 조건을 해당 요금제에서 확인하세요."],
    ["cancellation", "예약형", "숙소 예약", `${stay} 무료 취소 마감과 결제 통화 확인 후 예약하기`, `${stay} 무료 취소 마감 결제 통화`, "숙소 현지 시간의 마감, 환불 수단과 실제 결제 통화를 확인하세요."],
    ["checkin-extra", "예약형", "숙소 예약", `${stay} 이른 체크인이나 늦은 체크아웃을 요청하기 전 확인할 비용`, `${stay} 얼리 체크인 레이트 체크아웃 신청 요금`, "확정형 옵션과 현장 요청의 차이, 가능한 시간대와 비용을 문의하세요."],
    ["prepay", "예약형", "숙소 예약", `${stay} 선결제와 현장 결제 중 보증금·세금까지 확인하는 법`, `${stay} 보증금 세금 현장결제 숙박 예약`, "실 결제액에 포함된 항목과 체크인 때 별도로 승인되는 보증금을 구분하세요."],
    ["bed-arrangement", "비교형", "숙소 예약", `${stay} 침대가 두 개인 방과 별도 침실이 있는 객실 비교`, `${stay} 가족 객실 침대 두 개 별도 침실 비교`, "객실별 공식 침대 수와 방 분리, 수면 동선을 확인하세요. 투숙 정원과 침대 수는 별도로 보세요."],
    ["room-access", "정보형", "숙소 예약", `${stay} 로비에서 객실까지 유모차나 짐 이동 확인하기`, `${stay} 객실 엘리베이터 유모차 동선`, "로비 층과 객실 동, 계단이나 경사로 유무를 공식 지도로 확인하세요."],
    ["activity-time", "예약형", "현지 액티비티", `${region} ${activity} 오전과 오후 중 예약할 시간대 고르기`, `${region} ${activity} 오전 오후 예약 시간`, "운영사 시간표와 이동 시간, 실제 체험 시간 및 현지 날씨를 확인하세요."],
    ["activity-party", "예약형", "현지 액티비티", `${region} ${activity} 예약 전에 ${people} 참가 조건 확인`, `${region} ${activity} 연령 동반 인원 예약`, "최소·최대 인원, 아동 연령, 보호자 조건을 운영사에서 확인하세요."],
    ["activity-refund", "예약형", "현지 액티비티", `${region} ${activity}가 날씨로 취소될 때 환불과 변경 조건`, `${region} ${activity} 우천 취소 환불`, "운영사 취소와 이용자 취소가 구분되는지, 변경 신청 기한과 비용을 확인하세요."],
    ["activity-format", "비교형", "현지 액티비티", `${region} ${activity} 단독 진행과 다른 일행과 함께하는 상품 비교`, `${region} ${activity} 단독 조인 비교`, "해당 방식이 제공되는 운영사만 대상으로 차량, 진행 언어, 공유 인원을 비교하세요."],
    ["activity-pack", "정보형", "현지 액티비티", `${region} ${activity} 장비는 무엇을 빌리고 무엇을 챙길까`, `${region} ${activity} 장비 포함 대여`, "기본 제공 장비와 유료 대여 품목, 복장 규정이 있는지 확인하세요."],
    ["rain-plan", "비교형", "현지 액티비티", `${region} 비 오는 날 실내 체험과 취소 가능한 야외 일정 비교`, `${region} 비오는날 실내 체험 우천 일정`, "방문일에 문을 여는 실내 시설과 기상 변화에 따라 바꿀 수 있는 야외 일정을 비교하세요."],
    ["data", "예약형", "출발 전 준비", `${region} 여행용 eSIM 구매 전에 개통 시점과 데이터 공유 확인`, `${region} 이심 데이터 공유 개통 시점`, "단말 호환, 데이터 제한과 테더링 조건을 판매 상품별로 확인하세요."],
    ["offline", "정보형", "출발 전 준비", `${region} 도착 후 인터넷이 안 될 때 꺼내 쓸 예약 정보`, `${region} 여행 예약 바우처 오프라인 저장`, "항공권, 숙소 주소, 현지 예약 확인서와 장소를 휴대폰에 오프라인으로 저장하는 방법을 정리하세요."],
    ["weather-luggage", "정보형", "출발 전 준비", `${region} 우천과 실내 냉방을 모두 고려한 가족 짐 싸기`, `${region} 우천 실내 냉방 가족 짐 준비`, "여행 날짜의 기상 안내와 활동별 복장 제한을 확인해 공용 짐과 개인 짐을 나누세요."],
    ["currency", "비교형", "출발 전 준비", `${region} 출발 전 환전과 현지 카드 결제의 추가 비용 비교`, `${region} 환전 카드 결제 수수료 비교`, "환율 우대, 현지 통화 결제 여부와 ATM 또는 카드 수수료를 같은 금액으로 비교하세요."],
    ["airport-car", "예약형", "현지 여행", `${region} 공항 픽업 예약 전 차량 정원과 캐리어 수 확인`, `${region} 공항 픽업 차량 정원 캐리어`, "미팅 장소, 일행 수와 짐 수용량, 지연 시 대기 정책을 운영사에서 확인하세요."],
    ["local-walk", "정보형", "현지 여행", `${stay} 주변에서 첫날 장보기와 식사 동선 잡기`, `${stay} 근처 장보기 식사 도보`, "도착 시각에 영업하는 가게와 걸어갈 수 있는 식당을 지도에서 확인하세요."],
    ["day-pass", "비교형", "현지 여행", `${region} 하루 이동권과 개별 교통 결제 중 어느 쪽이 나을까`, `${region} 대중교통 일일권 개별 결제 비교`, "해당 지역의 실제 교통 상품, 타는 횟수, 가족 할인과 환승 조건을 비교하세요."],
    ["pickup-home", "정보형", "현지 여행", `${region} 체험이 끝난 뒤 숙소로 돌아오는 마지막 교통편 확인`, `${region} 저녁 마지막 교통편 숙소 복귀`, "체험 종료 장소, 막차, 택시 승차 위치와 지연 시 대안을 확인하세요."],
    ["footprint", "정보형", "여행지 결정", `${region} 첫 방문에서 가족 구성원별로 필요한 시설 먼저 고르기`, `${region} 가족 여행 구성원 편의시설`, "아이 휴식 공간이나 부모님 보행 동선처럼 실제로 필요한 시설을 정리하세요."],
    ["estimate", "정보형", "일정과 예산", `${region} 일정에서 예약이 필요한 날과 자유 일정인 날 나누기`, `${region} 사전예약 자유 일정 구성`, "마감이 있는 시설을 먼저 확인하고 자유 일정에 조정 여유를 주세요."],
    ["pickup-choice", "비교형", "현지 여행", `${region} 숙소 픽업과 지정 집결지로 이동하는 상품 비교`, `${region} 숙소 픽업 집결지 비교`, "첫 집결 시각, 숙소에서의 이동 거리와 복귀 장소를 비교하세요."],
    ["room-policy", "예약형", "숙소 예약", `${stay} ${people} 예약 전 객실 정원과 추가 침대 확인`, `${stay} ${people} 객실 정원 추가 침대`, "판매처 객실명과 공식 정원, 성인·아동 기준을 대조하세요."],
  ];
  return seeds.map(([slug, kind, stage, title, keyword, note]) => ({
    id: "decision-" + slug, kind, stage, title, keyword, note, status: "예정" as const, generated: true as const,
  }));
}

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
  const editorialKind = (item: Seed): Kind => item.step === 1 ? "정보형" : item.kind;
  const ordered = [...pool].sort((a, b) => Number(a.kind === "정보형" && a.step === 4) - Number(b.kind === "정보형" && b.step === 4));
  return ordered.filter((item) => {
    const kind = editorialKind(item);
    if (excludedIds.has("plan-" + item.kind + "-" + item.priority) || selected[kind] >= mix[kind]) return false;
    selected[kind] += 1;
    return true;
  })
    .sort((a, b) => a.step - b.step || a.priority - b.priority)
    .map((item): PlannedTopic => ({ id: "plan-" + item.kind + "-" + item.priority, title: item.title,
      kind: editorialKind(item),
      stage: stages[item.step], status: "예정", note: item.note, generated: true }));
}
