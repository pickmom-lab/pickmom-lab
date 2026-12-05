import type { Trip } from "./travel-plan";
import { topicKey, type SearchSignal } from "./travel-topic-evidence";

export const focusedTopicMinimum = 12;

const subjects = [
  { name: "웨딩 스냅", match: /웨딩|스냅|촬영/ },
  { name: "렌터카", match: /렌[트터]\s*카|렌탈 차량|자가운전/ },
  { name: "골프", match: /골프|라운딩|티타임/ },
  { name: "키즈 프로그램", match: /키즈|어린이\s*프로그램/ },
  { name: "호핑 투어", match: /호핑|스노클|다이빙/ },
  { name: "마사지", match: /스파|마사지/ },
  { name: "지역 간 이동", match: /이동|페리|항구|공항/ },
];

export function focusedSearchSubjects(details: string) {
  return subjects.filter(subject => subject.match.test(details)).map(subject => subject.name);
}

export function matchesTripExperience(trip: Trip, title: string, keyword: string) {
  const text = title + " " + keyword;
  if (/현지\s*체험(?:가|이|의|의\s*추천)?(?:\s|$)|자유\s*일정과\s*현지/.test(title)) return false;
  if (subjects.slice(0, 6).some(subject => subject.match.test(text) && !subject.match.test(trip.details) && !subject.match.test(trip.hotel))) return false;
  const relevant = subjects.filter(subject => subject.match.test(trip.details));
  return relevant.length === 0 || relevant.some(subject => subject.match.test(text)) ||
    Boolean(trip.hotel && topicKey(text).includes(topicKey(trip.hotel)));
}

export function buildFocusedTravelTopics(trip: Trip, signals: SearchSignal[] = []) {
  const region = trip.region.trim();
  const date = [region, trip.season.trim()].filter(Boolean).join(" ");
  const notes = trip.details;
  const origin = trip.routeOrigin?.trim() ||
    (/바르셀로나|barcelona/i.test(region) && /마요르카|mallorca/i.test(notes) ? region : "");
  const destination = origin === region && /마요르카|mallorca/i.test(notes) ? "마요르카" : region;
  const searchByKeyword = new Map(signals.map(signal => [topicKey(signal.keyword), signal]));
  const topics: { id: string; stage: string; title: string; keyword: string; note: string; reviewFocus: string; search?: SearchSignal; kind: "정보형"; status: "예정"; generated: true }[] = [];

  function add(id: string, stage: string, title: string, keyword: string, focus: string) {
    topics.push({
      id: "experience-" + id, stage, title, keyword, note: focus, reviewFocus: focus,
      search: searchByKeyword.get(topicKey(keyword)), kind: "정보형" as const, status: "예정" as const, generated: true as const,
    });
  }

  if (/웨딩|스냅|촬영/.test(notes)) {
    add("photo-locations", "현지 액티비티", region + " 웨딩 스냅, 촬영 장소를 고를 때 허가와 이동 동선",
      region + " 웨딩 스냅 촬영 장소 허가", "촬영 후보지의 허가 필요 여부와 드레스 차림으로 이동하기 쉬운 동선을 확인하세요.");
    add("photo-light", "현지 액티비티", date + " 웨딩 스냅, 일몰에 맞춰 시작하려면 몇 시가 좋을까",
      date + " 웨딩 스냅 일몰 촬영 시간 우천", "촬영일 일몰과 이동 시간을 맞추고 강풍·우천 시 실내 대안이나 일정 변경 조건을 확인하세요.");
    add("photo-delivery", "일정과 예산", region + " 웨딩 스냅 견적, 촬영 시간보다 먼저 확인할 원본과 보정 컷",
      region + " 웨딩 스냅 가격 원본 보정본", "촬영 인원과 장소를 맞춰 원본 제공, 보정 컷 수, 이동과 장소 추가비를 확인하세요.");
  }
  if (/웨딩|스냅/.test(notes)) {
    add("photo-prep", "출발 전 준비", region + " 웨딩 스냅 당일 헤어·메이크업과 촬영 장소 이동 순서",
      region + " 웨딩 스냅 헤어 메이크업 출장 이동", "숙소 방문과 샵 방문 중 어느 동선이 편한지 준비 시작 시간과 차량 픽업으로 계산하세요.");
  }
  if (origin && destination !== origin && !/^(대한민국|한국|스페인|베트남|미국|일본|호주)$/.test(origin)) {
    const route = origin + "에서 " + destination;
    const islandRoute = /마요르카|mallorca/i.test(destination) && /바르셀로나|barcelona/i.test(origin);
    if (islandRoute) add("island-transfer", "항공권", route + " 이동, 항공편과 페리는 숙소 도착까지 얼마나 걸릴까",
      origin + " " + destination + " 항공편 페리 이동 시간", "여행일에 실제 운항하는 편과 공항·항구 이동, 탑승 마감, 짐 조건을 합쳐 비교하세요.");
    else add("land-transfer", "항공권", route + " 이동, 숙소 도착까지 걸리는 시간과 짐 조건",
      origin + " " + destination + " 이동 시간 수하물", "여행일에 예약 가능한 교통편과 출발지·도착지 접근 시간을 확인하세요.");
    if (islandRoute) {
      add("return-connection", "항공권", destination + "에서 " + origin + "로 돌아오는 날, 귀국 항공편까지 얼마나 여유를 둘까",
        destination + " " + origin + " 귀국 환승 연결 시간", "페리·항공편 지연이나 별도 발권을 고려해 짐 재수속, 공항 이동, 귀국편 탑승 마감까지 계산하세요.");
    }
    if (islandRoute && /렌[트터]\s*카|렌탈 차량|자가운전/.test(notes)) {
      add("ferry-car", "일정과 예산", route + ", 렌터카를 페리에 싣기 전에 확인할 조건",
        origin + " " + destination + " 페리 렌터카 차량 반입", "렌터카 계약의 섬 이동 허용과 보험 적용 범위, 페리 차량 운임을 확인하고 섬에서 따로 빌리는 방법과 계산하세요.");
    }
  }
  if (/렌[트터]\s*카|렌탈 차량|자가운전/.test(notes)) {
    add("car-counter", "현지 여행", date + " 렌터카, 도착편이 늦어도 인수할 수 있을까",
      region + " 렌터카 공항 인수 영업시간 반납", "도착 터미널과 영업 마감, 지연 도착 처리, 영업시간 외 반납 조건을 업체별로 확인하세요.");
    add("car-deposit", "일정과 예산", region + " 렌터카, 보험을 골라도 카드 보증금이 필요한가",
      region + " 렌터카 보험 보증금 신용카드", "운전자 명의 카드 조건과 보증금, 면책금, 보장에서 빠지는 항목을 구분하세요.");
    add("car-parking", "현지 여행", region + " 렌터카 여행, 숙소 주차와 구시가지 진입 전에 확인할 것",
      region + " 렌터카 숙소 주차 구시가지 진입", "실제 숙소 주차 공간과 예약 여부, 방문지 차량 진입 제한과 대체 주차장을 확인하세요.");
  }
  if (/렌[트터]\s*카|렌탈 차량|자가운전/.test(notes) && /마요르카|mallorca/i.test(region)) {
    add("car-days", "일정과 예산", "마요르카 렌터카, 팔마 도심에 머무는 날에도 빌리는 게 나을까",
      "마요르카 팔마 렌터카 필요한 날 도심 주차", "팔마 시내 도보·대중교통 동선과 차가 필요한 외곽 일정을 나눠 렌트 일수와 주차비를 비교하세요.");
    add("car-size", "현지 여행", "마요르카 렌터카 크기 고르기, 해변 짐과 산간 마을 주차를 함께 고려한다면",
      "마요르카 렌터카 소형차 트렁크 산간 마을 주차", "일행의 실제 캐리어 크기, 차체와 트렁크 공간, 방문지 주차 폭을 확인하세요.");
  }
  if (/골프|라운딩|티타임/.test(notes)) {
    add("golf", "현지 액티비티", date + " 골프 라운딩, 티타임과 그린피 외에 확인할 비용",
      region + " 골프 그린피 카트 클럽 대여", "입력한 골프장이 있다면 해당 운영사의 티타임과 카트·클럽 대여 포함 여부를 확인하세요.");
  }
  if (/키즈|어린이\s*프로그램/.test(notes)) {
    const venue = trip.hotel.trim() || region;
    add("kids", "현지 액티비티", venue + " 키즈 프로그램, 보호자 동반이 필요한 나이와 예약 방법",
      venue + " 키즈클럽 나이 보호자 동반", "프로그램별 최소 나이와 보호자 동반, 예약이 필요한 회차를 확인하세요.");
  }
  if (/호핑|스노클|다이빙/.test(notes)) {
    add("water", "현지 액티비티", date + " 호핑·스노클링, 입수 조건과 날씨 취소 기준",
      region + " 호핑 스노클링 입수 조건 우천", "운영사별 입수 가능 나이, 구명조끼와 기상 취소 기준을 확인하세요.");
  }
  if (/스파|마사지/.test(notes)) {
    add("spa", "현지 여행", region + " 마사지 이용 전 샤워·짐보관과 공항 이동 시간 확인",
      region + " 마사지 샤워 짐보관 공항 이동", "샤워와 짐보관 제공 범위, 마지막 예약 시간과 공항 이동 시간을 확인하세요.");
  }
  if (topics.length === 0 && !notes.trim() && !trip.hotel.trim()) {
    add("arrival", "현지 여행", date + " 첫날 도착지에서 숙소까지, 막차와 늦은 체크인 확인",
      region + " 공항 시내 이동 막차 체크인", "도착 터미널, 여행일 막차와 체크인 마감 시간으로 첫날 동선을 정리하세요.");
  }
  return topics;
}

