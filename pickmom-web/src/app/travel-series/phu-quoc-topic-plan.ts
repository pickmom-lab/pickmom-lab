import { travelStages } from "../components/nha-trang-plan";
import type { Kind } from "./travel-plan";
import { topicKey, type SearchSignal, type TopicSource } from "./travel-topic-evidence";

const sources = {
  weather: { title: "베트남 관광청 날씨", url: "https://vietnam.travel/things-to-do/weather-and-climate-vietnam/" },
  tourism: { title: "베트남 관광청 푸꾸옥", url: "https://vietnam.travel/place-to-go/mekong-delta/phu-quoc/" },
  newWorld: { title: "뉴월드 공식 객실", url: "https://phuquoc.newworldhotels.com/en/accommodation/" },
  residences: { title: "프리미어 레지던스 공식 객실", url: "https://premierresidencesphuquoc.com/rooms-suites/" },
  wonderworld: { title: "빈펄 원더월드 공식 객실", url: "https://vinpearl.com/en/hotels/vinpearl-wonderworld-phu-quoc/rooms" },
  vinpearl: { title: "빈펄 리조트 앤 스파 공식 안내", url: "https://vinpearl.com/en/hotels/vinpearl-resort-spa-phu-quoc" },
  village: { title: "프리미어 빌리지 공식 객실", url: "https://www.premiervillage-phuquoc.com/our-villas/" },
  safari: { title: "빈원더스 공식 입장권 안내", url: "https://vinwonders.com/en/wonderpedia/news/notice-of-adjustment-to-entrance-ticket-prices-at-vinpearl-safari-phu-quoc/" },
  sun: { title: "선월드 공식 혼똠 이용권 안내", url: "https://sunworld.vn/vi/hon-thom/di-chuyen/thong-bao-bang-gia-tai-sun-world-phu-quoc-tu-24-04-2023html" },
} satisfies Record<string, TopicSource>;

const seeds: [number, Kind, string, string, string, (keyof typeof sources)[]][] = [
  [0, "정보형", "weather", "푸꾸옥 월별 날씨와 건기·우기, 아이 물놀이하기 좋은 시기", "푸꾸옥 월별 날씨 건기 우기 물놀이", ["weather"]],
  [0, "정보형", "map", "푸꾸옥 북부·중부·남부 지도와 주요 관광지 위치", "푸꾸옥 지도 북부 중부 남부 관광지", ["tourism"]],
  [0, "정보형", "kids", "푸꾸옥 아이와 가볼 만한 곳, 연령별로 고르기", "푸꾸옥 아이와 가볼만한곳 연령별", ["tourism"]],
  [1, "정보형", "itinerary", "푸꾸옥 4박 5일 가족여행 북부·남부 동선", "푸꾸옥 가족여행 4박 5일 일정 동선", ["tourism"]],
  [1, "정보형", "budget", "푸꾸옥 가족여행 경비에서 숙박비와 입장권 예산 잡기", "푸꾸옥 가족여행 경비 숙박비 입장권", []],
  [1, "정보형", "rain", "푸꾸옥 비 오는 날 아이와 갈 실내 관광지, 북부·중부·남부별로 찾기", "푸꾸옥 비오는날 아이 실내 관광지 지역별", []],
  [2, "정보형", "arrival", "푸꾸옥 직항 밤 도착, 아이 둘과 캐리어 들고 공항에서 숙소까지", "푸꾸옥 밤도착 공항 숙소 가족 캐리어", []],
  [2, "정보형", "flight", "푸꾸옥 가족 항공권 아이 수하물·좌석 지정·여권 영문명", "푸꾸옥 가족 항공권 아이 수하물 좌석 여권 영문명", []],
  [3, "예약형", "garden", "뉴월드 푸꾸옥 가든 풀빌라 침실 수·정원·전용 수영장", "푸꾸옥 뉴월드 가든 풀빌라 정원 침실", ["newWorld"]],
  [3, "예약형", "premium", "뉴월드 푸꾸옥 프리미엄 풀빌라 침대·거실·가족 정원", "푸꾸옥 뉴월드 프리미엄 풀빌라 침대 정원", ["newWorld"]],
  [3, "예약형", "apartment", "프리미어 레지던스 푸꾸옥 2베드룸 아파트 아이 2명 침대 배치", "푸꾸옥 프리미어 레지던스 2베드룸 침대 가족", ["residences"]],
  [3, "예약형", "residences-villa", "프리미어 레지던스 푸꾸옥 3베드룸 가든 빌라 대가족 정원과 전용 수영장", "푸꾸옥 프리미어 레지던스 3베드룸 가든 빌라 정원", ["residences"]],
  [3, "예약형", "ocean-haven", "빈펄 원더월드 오션 헤이븐 2베드룸, 성인 3명이 각자 잘 침대가 있을까", "푸꾸옥 빈펄 원더월드 오션 헤이븐 2베드룸 성인 3명 침대", ["wonderworld"]],
  [3, "예약형", "family-safari", "빈펄 원더월드 푸꾸옥 패밀리 사파리 빌라, 입장권은 몇 명까지 포함될까", "푸꾸옥 빈펄 원더월드 패밀리 사파리 빌라 입장권 포함", ["wonderworld"]],
  [3, "예약형", "ocean-view", "빈펄 리조트 앤 스파 푸꾸옥 3베드룸 오션뷰 빌라 킹·트윈 침대 배치", "푸꾸옥 빈펄 리조트 앤 스파 3베드룸 오션뷰 침대", ["vinpearl"]],
  [3, "예약형", "beachfront", "프리미어 빌리지 푸꾸옥 3베드룸 비치프런트 풀빌라 해변 접근과 침실 배치", "푸꾸옥 프리미어 빌리지 비치프런트 풀빌라 3베드룸", ["village"]],
  [3, "비교형", "compare-new-world", "푸꾸옥 뉴월드 가든 vs 프리미엄 풀빌라 객실과 총액 비교", "푸꾸옥 뉴월드 가든 프리미엄 풀빌라 비교", ["newWorld"]],
  [3, "비교형", "compare-two-bedrooms", "푸꾸옥 4인 가족 숙소 프리미어 레지던스 vs 원더월드 2베드룸", "푸꾸옥 프리미어 레지던스 빈펄 원더월드 2베드룸 비교", ["residences","wonderworld"]],
  [3, "비교형", "compare-gardens", "푸꾸옥 대가족 풀빌라 비교, 뉴월드 vs 프리미어 레지던스에 성인 6명·아이 2명이 묵을 수 있을까", "푸꾸옥 뉴월드 프리미어 레지던스 대가족 풀빌라 성인 6명 아이 2명", ["newWorld","residences"]],
  [3, "비교형", "compare-north", "푸꾸옥 북부 빈펄 원더월드 사파리 빌라 vs 리조트 앤 스파 오션뷰 빌라", "푸꾸옥 빈펄 원더월드 리조트 앤 스파 3베드룸 비교", ["wonderworld","vinpearl"]],
  [3, "비교형", "compare-south", "푸꾸옥 프리미어 레지던스 3베드룸 아파트 vs 프리미어 빌리지 비치프런트 풀빌라", "푸꾸옥 프리미어 레지던스 프리미어 빌리지 3베드룸 비교", ["residences","village"]],
  [4, "예약형", "safari", "푸꾸옥 빈펄 사파리 단독 입장권 아동 기준과 포함 범위", "푸꾸옥 빈펄 사파리 입장권 아동 기준", ["safari"]],
  [4, "예약형", "day-combo", "푸꾸옥 빈원더스·빈펄 사파리 1일 콤보, 아이 키 기준과 입장 순서", "푸꾸옥 빈원더스 빈펄 사파리 1일 콤보 아동 키", ["safari"]],
  [4, "예약형", "cable-car", "푸꾸옥 혼똠 케이블카·아쿠아토피아 이용권에 포함되는 시설", "푸꾸옥 혼똠 케이블카 아쿠아토피아 이용권", ["sun"]],
  [4, "비교형", "compare-park", "푸꾸옥 빈원더스 단독권 vs 사파리 1일 콤보 아이 동반 일정", "푸꾸옥 빈원더스 단독권 사파리 콤보 비교", ["safari"]],
  [4, "비교형", "compare-safari", "푸꾸옥 빈펄 사파리 단독권 vs 2일 콤보, 데일리 투어가 필요한 가족은?", "푸꾸옥 사파리 단독권 데일리 투어 2일 콤보 차이", ["safari"]],
  [4, "비교형", "compare-cable", "푸꾸옥 혼똠 케이블카 기본권 vs 점심 콤보, 4인 가족이 실제로 내는 돈", "푸꾸옥 케이블카 아쿠아토피아 점심 콤보 가족 총액 비교", ["sun"]],
  [4, "정보형", "stroller", "푸꾸옥 빈펄 사파리 유모차 동선과 아이와 쉬는 곳", "푸꾸옥 빈펄 사파리 유모차 이동 동선", []],
  [5, "정보형", "swim", "푸꾸옥 아이 물놀이 준비물, 워터파크와 리조트 수영장", "푸꾸옥 아이 물놀이 준비물 워터파크", []],
  [6, "정보형", "market", "푸꾸옥 밤비행기 귀국 전 체크아웃하고 짐 맡기고 씻을 곳", "푸꾸옥 밤비행기 체크아웃 짐보관 샤워", []],
];

const reviewFocus: Partial<Record<string, string>> = {
  "rain": "당일 운영 여부, 숙소에서 걸리는 시간, 유모차 이용 가능 여부를 확인하세요.",
  "market": "숙소 짐보관, 샤워 가능한 시설, 공항으로 출발할 시간을 순서대로 확인하세요.",
  "arrival": "숙소 셔틀 막차, 차량의 짐 수용량, 지연 도착 시 체크인 방법을 확인하세요.",
  "day-combo": "아이 기준, 두 시설 입장 가능 시간, 마지막 입장 시각과 이동 시간을 확인하세요.",
  "compare-cable": "같은 날 성인 2명과 아이 2명 기준으로 워터파크 포함 여부, 아동 기준, 식사 포함 총액을 비교하세요.",
  "compare-gardens": "성인·아동 정원, 침대 배치, 추가 침구와 조식을 포함한 총액을 같은 날짜로 확인하세요.",
  "family-safari": "객실 이름만으로 입장권 포함을 판단하지 말고 요금제별 대상 인원과 이용 날짜를 확인하세요.",
  "ocean-haven": "성인 3명 예약 가능 여부와 기본 침대 수, 추가 침구 요금을 확인하세요.",
  "compare-safari": "이용 날짜, 아동 기준, 데일리 투어 집결 시간과 가족 총액을 비교하세요.",
};

export function isPhuQuoc(region: string) {
  return /^(푸꾸옥|phu\s*quoc|phú\s*quốc)$/i.test(region.trim());
}

export function buildPhuQuocTopics(signals: SearchSignal[] = []) {
  const observed = new Map(signals.map(signal => [topicKey(signal.keyword), signal]));
  return seeds.map(([stage, kind, id, title, keyword, sourceIds]) => ({
    id: "phu-quoc-" + id,
    stage: travelStages[stage],
    kind,
    title,
    keyword,
    search: observed.get(topicKey(keyword)),
    status: "예정" as const,
    generated: true as const,
    reviewFocus: reviewFocus[id],
    note: reviewFocus[id] ?? (stage === 3 && kind === "비교형"
      ? "같은 숙박일과 성인·아동 인원으로 객실 정원, 침대, 세금 포함 총액, 조식과 취소 조건을 비교하세요. 연결이 확인된 경우에만 숙소별 제휴 링크를 표시하세요."
      : kind === "비교형"
        ? "같은 방문일과 인원으로 포함 범위, 아동 조건, 총액과 취소 규정을 비교하세요."
        : kind === "예약형"
          ? "공식 상품명과 포함 범위를 확인하세요. 정원과 아동 기준, 날짜별 요금과 예약 가능 여부는 해당 상품에서 확인하세요."
          : "여행자가 찾는 위치, 이용 조건 또는 준비 방법을 공식 자료로 확인하세요."),
    evidence: sourceIds.map(source => sources[source]),
  }));
}
