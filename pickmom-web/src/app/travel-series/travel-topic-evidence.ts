import type { Kind } from "./travel-plan";

export type TopicSource = { url: string; title: string };
export type ShoppingStatus = "ok" | "empty" | "not-configured" | "unavailable";
export type SearchSignal = {
  keyword: string;
  provider: "google" | "naver" | "naver-shopping";
  market?: "inbound";
  pc?: number | string;
  mobile?: number | string;
};

export const topicKey = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const marriott = "https://www.marriott.com/en-us/hotels/hnlks-sheraton-princess-kaiulani-waikiki-beach/";
const rooms = { url: marriott + "rooms/", title: "Marriott 공식 객실·투숙 조건" };
const overview = { url: marriott + "overview/", title: "Marriott 공식 시설·이용 안내" };
const dining = { url: marriott + "dining/", title: "Marriott 공식 다이닝 안내" };
const waikiki = { url: "https://www.marriott.com/en-us/hotels/hnlws-sheraton-waikiki-beach-resort/overview/", title: "쉐라톤 와이키키 공식 안내" };
const kaiulaniKorean = "쉐라톤 프린세스 카이울라니";
const kaiulaniEnglish = "Sheraton Princess Kaiulani";

export function travelSearchSubject(hotel: string, region: string) {
  const normalized = topicKey(hotel);
  return /sheratonprincesskaiulani|[쉐셰]라톤프린세스카이울라니/.test(normalized)
    ? kaiulaniKorean
    : hotel.trim() || region.trim();
}

export function travelSearchAliases(subject: string) {
  return subject === kaiulaniKorean ? [subject, kaiulaniEnglish] : [subject];
}

type Intent = "compare" | "occupancy" | "fee" | "breakfast" | "parking" | "pool" | "location" | "roomTypes" | "kids" | "golf" | "transport";
type Question = { kind: Kind; title: string; note: string };
const questions: Record<Intent, Question> = {
  compare: { kind: "비교형", title: "예약 전에 비교할 조건", note: "같은 날짜와 인원의 객실 총액, 침대 구성, 위치와 취소 조건을 맞춰 비교하세요." },
  occupancy: { kind: "예약형", title: "객실별 투숙 정원과 침대 조건", note: "공식 객실명과 아동 나이 기준, 침대 구성과 추가 침대 허용 여부를 객실별로 확인하세요." },
  fee: { kind: "예약형", title: "리조트피에 포함되는 것과 별도 비용", note: "예약 화면에서 필수 요금, 세금, 실제 현장 결제액 및 포함 시설을 확인하세요." },
  breakfast: { kind: "예약형", title: "조식 포함 요금제와 아이 조식 확인 기준", note: "조식 포함 인원, 어린이 요금, 별도 결제 조건을 확인하세요." },
  parking: { kind: "정보형", title: "렌터카를 가져갈 때 주차 방식과 요금", note: "셀프·발레 주차, 재입차와 이용 당일 요금을 확인하세요." },
  pool: { kind: "정보형", title: "아이와 수영장을 이용할 때 알아둘 점", note: "수영장 운영 시간과 아동 동반 규정을 확인하세요." },
  location: { kind: "정보형", title: "숙소에서 해변과 주변 편의시설까지 이동하는 법", note: "공식 지도에서 도보 접근과 실제 이동 경로를 확인하세요." },
  roomTypes: { kind: "비교형", title: "객실 전망과 객실 유형별 차이", note: "공식 객실명, 전망 분류, 침대와 예약 조건을 비교하세요." },
  kids: { kind: "정보형", title: "키즈 프로그램 나이와 보호자 동반 조건", note: "대상 연령, 운영 시간, 보호자 동반과 예약 조건을 확인하세요." },
  golf: { kind: "비교형", title: "골프 라운딩 비용과 티타임 비교", note: "같은 날짜의 그린피·캐디피·카트비와 이동 시간을 비교하세요." },
  transport: { kind: "정보형", title: "공항에서 숙소까지 이동 방법과 짐 조건", note: "공항 픽업 위치, 운행 시간, 짐과 인원 제한을 확인하세요." },
};

export function topicIntent(value: string): Intent | undefined {
  if (/\bvs\.?\s|(?:쉐라톤|셰라톤)\s*와이키키.*카이울라니|카이울라니.*(?:쉐라톤|셰라톤)\s*와이키키/i.test(value)) return "compare";
  if (/정원|\d\s*(?:인|명)\s*(?:가족|객실|투숙)|엑스트라\s*베드|롤어웨이|트리플룸|occupancy|rollaway|extra bed/i.test(value)) return "occupancy";
  if (/리조트\s*(?:피|요금)|현장\s*결제|resort fee/i.test(value)) return "fee";
  if (/조식|아침\s*식사|breakfast/i.test(value)) return "breakfast";
  if (/주차|발레|parking/i.test(value)) return "parking";
  if (/수영장|풀장|\bpool\b/i.test(value)) return "pool";
  if (/위치|주소|도보|해변.*(?:거리|이동|접근)|location|walk/i.test(value)) return "location";
  if (/오션뷰|시티뷰|리노베이션|객실\s*(?:구성|유형|차이|전망)|\bocean view\b|renovated|rooms? comparison/i.test(value)) return "roomTypes";
  if (/키즈\s*(?:클럽|프로그램)|kids club/i.test(value)) return "kids";
  if (/골프|라운딩|티타임|golf/i.test(value)) return "golf";
  if (/공항.*(?:이동|셔틀|픽업)|airport.*(?:shuttle|transfer)/i.test(value)) return "transport";
}

export function inferPreparationStage(title: string, keyword?: string) {
  const text = title + " " + (keyword ?? "");
  if (/여행지\s*(?:선택|고르기|비교)|(?:어느\s*섬|어느\s*지역)|어디가\s*좋|갈지.*갈지/.test(text)) return 0;
  if (/\b(itinerary|travel budget)\b/i.test(text)) return 1;
  if (/\b(flights?|airfare)\b/i.test(text)) return 2;
  if (/\b(where to stay|hotels?|accommodation)\b/i.test(text)) return 3;
  if (/\b(airport transfer|train pass|transport|subway)\b/i.test(text)) return 6;
  if (/\b(things to do|day tours?|attractions?|tickets?)\b/i.test(text)) return 4;
  if (/여행\s*예산|경비|숙박일.*배분|여행\s*시기|며칠|[1-9]\s*박\s*[1-9]\s*일/.test(text)) return 1;
  if (/항공권|직항|발권|공항\s*환승|수하물\s*연결/.test(text)) return 2;
  if (/준비물|출발\s*전|여행자\s*보험|여권|이심|eSIM|옷차림/i.test(text)) return 5;
  if (/공항.*(?:버스|셔틀|픽업|이동)|대중교통|트롤리|시내\s*버스|렌터카.*(?:픽업|인수)|장보기|시장/.test(text)) return 6;
  if (/객실|숙소|호텔|리조트피|조식|스위트|풀빌라/.test(text)) return 3;
  if (/서핑|스노클|폭포|액티비티|키즈\s*클럽|골프|국립공원|입장권|수족관|동물원/.test(text)) return 4;
}

type TopicInput = { title: string; id?: string; keyword?: string };

export function keywordTopicKey(topic: TopicInput) {
  if (topic.id?.startsWith("evidence-place-")) return topic.id;
  if (/^party-\d+-\d+-compare$/.test(topic.id ?? "")) return "party-room-comparison";
  return topicIntent(topic.title) ?? topicIntent(topic.keyword ?? "") ?? topicKey(topic.keyword ?? topic.title);
}

const kaiulaniQuestions: Array<[Intent, string, string, TopicSource[]]> = [
  ["occupancy", "더블베드 객실을 4인 가족이 예약할 때 정원과 추가 침대 확인", "객실별 최대 정원이 달라요. 예약 전 더블형과 킹형을 구분하고 성인 2명·아이 2명 및 아이 나이로 검색하세요.", [rooms]],
  ["fee", "리조트피에 포함되는 레이 만들기와 별도 현장 비용", "공식 안내에는 레이 만들기가 리조트피에 포함된다고 나와요. 예약 화면의 필수 요금과 세금, 별도 이용료는 날짜를 지정해 확인하세요.", [overview]],
  ["breakfast", "조식 포함 예약과 현장 조식 중 아이 동반 가족이 확인할 것", "공식 식당과 요금제를 구분해 조식 포함 인원과 아동 요금을 확인하세요.", [dining]],
  ["roomTypes", "아이나하우 타워 오션뷰와 일반 객실의 전망·침대 차이", "공식 객실 안내는 리뉴얼한 아이나하우 타워의 오션뷰를 별도 안내해요. 객실명과 전망, 침대 구성을 확인하세요.", [rooms]],
  ["compare", "쉐라톤 와이키키와 비교할 때 해변 접근과 가족 객실의 차이", "두 호텔을 혼동하기 쉬워요. 같은 날짜의 4인 객실, 해변까지 이동과 포함 혜택을 각각 공식 사이트에서 확인하세요.", [overview, waikiki]],
  ["parking", "렌터카 여행의 셀프주차와 와이키키 도보 이동 비교", "공식 FAQ는 셀프주차와 발레 미운영을 안내해요. 렌터카 이용일과 재입차, 해당 날짜의 주차료를 확인하세요.", [overview]],
  ["pool", "아이와 수영장에 갈 때 운영 시간과 이용 조건", "공식 시설 안내에서 운영 시간과 가족 이용 조건을 확인하세요.", [overview]],
  ["location", "와이키키 해변과 와이키키 마켓까지 아이와 걷는 동선", "호텔 공식 FAQ에 나온 와이키키 마켓 위치와 실제 도보 경로를 지도에서 확인하세요.", [overview]],
];

export function buildEvidenceTopics(hotel: string, region: string, signals: SearchSignal[], adults?: number, children?: number) {
  const subject = travelSearchSubject(hotel, region);
  if (!subject) return [];
  const candidates = new Map<Intent, SearchSignal>();
  for (const signal of signals) {
    const normalized = topicKey(signal.keyword);
    const alias = travelSearchAliases(subject).find(name => normalized.includes(topicKey(name)));
    if (!alias) continue;
    const suffix = normalized.replace(topicKey(alias), "");
    const intent = topicIntent(suffix) ?? topicIntent(signal.keyword.replace(subject, ""));
    const previous = intent && candidates.get(intent);
    const monthly = (candidate: SearchSignal) => (typeof candidate.pc === "number" ? candidate.pc : 0) + (typeof candidate.mobile === "number" ? candidate.mobile : 0);
    if (intent && (!previous || (signal.provider === "naver" && (previous.provider !== "naver" || monthly(signal) > monthly(previous))))) {
      candidates.set(intent, signal);
    }
  }
  const create = (intent: Intent, title: string, note: string, evidence: TopicSource[]) => {
    const search = candidates.get(intent);
    return {
      id: "evidence-" + intent, kind: questions[intent].kind, status: "예정" as const,
      stage: intent === "golf" || intent === "kids" ? "현지 액티비티" : intent === "transport" ? "현지 여행" : "숙소 예약",
      title: subject + " " + title, note, keyword: search?.keyword, search, evidence,
    };
  };
  const isKaiulani = subject === kaiulaniKorean;
  const curated = isKaiulani ? kaiulaniQuestions.map(([intent, title, note, sources]) => {
    if (intent === "occupancy" && (adults !== 2 || children !== 2)) {
      return create(intent, questions.occupancy.title, questions.occupancy.note, sources);
    }
    return create(intent, title, note, sources);
  }) : [];
  const used = new Set(isKaiulani ? kaiulaniQuestions.map(([intent]) => intent) : []);
  const live = Array.from(candidates.keys()).filter(intent => !used.has(intent)).map(intent =>
    create(intent, questions[intent].title, questions[intent].note, []));
  return [...curated, ...live];
}
