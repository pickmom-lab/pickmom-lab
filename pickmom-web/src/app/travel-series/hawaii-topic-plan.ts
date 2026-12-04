import type { Kind } from "./travel-plan";
import type { SearchSignal, TopicSource } from "./travel-topic-evidence";

const guide = (title: string, url: string) => ({ title, url });
const waikiki = guide("하와이 관광청 와이키키 안내", "https://www.gohawaii.com/islands/oahu/regions/honolulu/Waikiki");
const beach = guide("하와이 관광청 와이키키 해변 안내", "https://www.gohawaii.com/islands/oahu/things-to-do/beaches/waikiki-beach");
const oahu = guide("하와이 관광청 오아후 안내", "https://www.gohawaii.com/oahu");
const airport = guide("호놀룰루 공항 버스·스카이라인", "https://airports.hawaii.gov/hnl/the-bus-and-skyline/");
const diamond = guide("하와이 주립공원 다이아몬드 헤드", "https://dlnr.hawaii.gov/dsp/parks/oahu/diamond-head-state-monument/");
const hanauma = guide("호놀룰루 시 하나우마 베이 예약", "https://honolulu.gov/parks-hbay/home.html");
const zoo = guide("호놀룰루 시 동물원 안내", "https://honolulu.gov/zoo");
const palace = guide("이올라니 궁전 공식 투어 안내", "https://www.iolanipalace.org/visit/tours-admission/");
const aquarium = guide("와이키키 수족관 공식 입장 안내", "https://www.waikikiaquarium.org/visit/admission-information/");
const kualoa = guide("쿠알로아랜치 UTV 랩터 공식 예약 안내", "https://www.kualoa.com/tours-and-activities/utv-raptor-tour");
const kualoaPickup = guide("쿠알로아랜치 픽업·아동 조건 FAQ", "https://www.kualoa.com/faq");
const water = guide("하와이 관광청 오아후 해양 활동", "https://www.gohawaii.com/islands/oahu/things-to-do/water-activities");
const pearl = guide("미국 국립공원청 진주만 예약 안내", "https://www.nps.gov/perl/planyourvisit/permits.htm");
const hilo = guide("하와이 관광청 힐로 안내", "https://www.gohawaii.com/islands/hawaii-big-island/regions/hilo");
const hiloAirport = guide("힐로 공항 환승·수하물 FAQ", "https://airports.hawaii.gov/ito/frequently-asked-questions/");
const rental = guide("힐로 공항 렌터카 안내", "https://airports.hawaii.gov/ito/getting-to-from/ground-transportation/car-rentals-shuttles/");
const volcano = guide("미국 국립공원청 화산 국립공원 방문 안내", "https://www.nps.gov/havo/planyourvisit/");
const volcanoRoutes = guide("미국 국립공원청 화산 국립공원 교통 안내", "https://www.nps.gov/havo/planyourvisit/directions.htm");
const akaka = guide("하와이 주립공원 아카카 폭포", "https://dlnr.hawaii.gov/dsp/parks/Hawaii/akaka-falls-state-park/");
const rainbow = guide("하와이 주립공원 와일루쿠 강", "https://dlnr.hawaii.gov/dsp/parks/hawaii/wailuku-river-state-park/");
const market = guide("하와이 관광청 힐로 파머스마켓", "https://www.gohawaii.com/islands/hawaii-big-island/regions/hilo/hilo-farmers-market");
const gardens = guide("하와이 관광청 릴리우오칼라니 정원", "https://www.gohawaii.com/islands/hawaii-big-island/regions/hilo/liliuokalani-gardens");
const island = guide("하와이 관광청 빅아일랜드 지역 안내", "https://www.gohawaii.com/islands/hawaii-big-island/regions");
const beaches = guide("하와이 관광청 빅아일랜드 해변 안내", "https://www.gohawaii.com/islands/hawaii-big-island/things-to-do/beaches");
const botanical = guide("하와이 열대식물원 입장 안내", "https://htbg.com/plan-your-visit/");
const maunakea = guide("하와이대 마우나케아 방문·투어 안내", "https://hilo.hawaii.edu/maunakea/visitor-information/important-things-to-know");
const maunakeaSafety = guide("하와이대 마우나케아 안전 기준", "https://hilo.hawaii.edu/maunakea/visitor-information/public-safety");

type Seed = [id: string, kind: Kind, stage: string, title: string, note: string, match: RegExp, sources: TopicSource[]];
const action = "현지 액티비티";
const local = "현지 여행";
const stay = "숙소 예약";
const flight = "항공권";
const budget = "일정과 예산";
const choice = "여행지 결정";

const waikikiPlan: Seed[] = [
  ["waikiki-airport", "비교형", local, "호놀룰루 공항에서 와이키키까지 버스·셔틀·택시 비교", "수하물과 아이 동반, 도착 시간, 호텔 앞 하차 여부를 기준으로 보세요.", /공항.*(?:이동|버스|셔틀|픽업|택시)|airport.*(?:bus|transfer|shuttle)/i, [airport]],
  ["waikiki-beach", "비교형", action, "아이와 와이키키 해변 구간 고르기: 쿠히오와 포트 드러시", "입수 조건과 구조원, 샤워·화장실 위치를 해변 구간별로 확인하세요.", /(?:와이키키|waikiki).*(?:해변|beach).*?(?:아이|가족|수영|swim)|쿠히오/i, [beach]],
  ["waikiki-stay", "비교형", stay, "와이키키 해변 앞 숙소와 쿠히오 애비뉴 숙소의 차이", "같은 날짜 기준 해변까지 걸어가는 길, 조식 동선과 객실 총액을 비교하세요.", /숙소\s*(?:위치|추천|비교)|(?:와이키키|waikiki).*(?:호텔|호텔추천)/i, [waikiki]],
  ["waikiki-diamond", "예약형", action, "와이키키에서 다이아몬드 헤드 가기: 입장과 주차 예약", "비거주자 예약 종류, 입장 시간, 주차 가능 여부를 출발 전에 확인하세요.", /다이아몬드\s*헤드|diamond\s*head/i, [diamond]],
  ["waikiki-hanauma", "예약형", action, "하나우마 베이 입장권과 와이키키 픽업 포함 예약 비교", "입장만 하는 예약과 교통 포함 상품의 신청 시점, 아동 조건, 취소 여부를 확인하세요.", /하나우마|hanauma/i, [hanauma]],
  ["waikiki-surf", "예약형", action, "와이키키 서핑 강습을 처음 예약할 때 보는 조건", "최소 연령, 수영 조건, 장비 포함과 파도에 따른 변경 여부를 운영사에서 비교하세요.", /서핑|surf/i, [beach, water]],
  ["waikiki-kualoa", "예약형", action, "쿠알로아랜치 UTV 랩터 예약 전 와이키키 셔틀과 아동 탑승 조건", "예약 화면에서 왕복 교통을 별도로 추가하는지, 픽업 장소와 운전·동승 연령이 어떻게 다른지 확인하세요.", /쿠알로아|kualoa|\butv\b/i, [kualoa, kualoaPickup]],
  ["waikiki-canoe", "비교형", action, "와이키키 아웃리거 카누와 서핑 중 가족 체험 고르기", "동시에 참여할 수 있는 인원, 직접 노를 젓는 범위와 연령 조건을 비교하세요.", /카누|canoe/i, [water]],
  ["waikiki-zoo", "비교형", action, "와이키키 동물원과 수족관 중 아이와 어디를 갈까", "야외 체류 시간, 아이가 관심 있는 전시, 해변 일정과 이어지는 동선을 비교하세요.", /동물원|수족관|aquarium|zoo/i, [zoo, waikiki]],
  ["waikiki-trolley", "비교형", local, "와이키키에서 알라모아나까지 트롤리와 시내버스 비교", "호텔 근처 정류장, 왕복 배차와 가족 요금을 같은 날짜로 확인하세요.", /트롤리|trolley|알라모아나/i, [oahu, airport]],
  ["waikiki-pearl", "예약형", action, "와이키키에서 진주만 가기: USS 애리조나와 일반 방문 차이", "기념관 프로그램 예약, 방문자센터 이용, 출입 제한 물품을 구분하세요.", /진주만|pearl\s*harbor|uss\s*arizona/i, [pearl, oahu]],
  ["waikiki-palace", "예약형", action, "와이키키에서 이올라니 궁전 가기: 도슨트·오디오 투어 예약", "투어별 진행 언어, 예약 시간, 가족 구성원의 입장 조건을 확인하세요.", /이올라니|iolani/i, [palace]],
  ["waikiki-aquarium-ticket", "예약형", action, "와이키키 수족관 현장 입장권과 어린이 요금 기준", "개인 방문의 현장 구매와 단체 예약을 구분하고 어린이 연령 기준을 확인하세요.", /수족관.*(?:입장권|요금)|aquarium.*(?:ticket|admission)/i, [aquarium]],
  ["waikiki-north", "비교형", local, "와이키키를 거점으로 노스쇼어 당일치기: 렌터카와 투어", "북부 해안에서 방문할 곳, 자가운전 주차와 투어 하차 시간을 비교하세요.", /노스쇼어|north\s*shore/i, [oahu]],
  ["waikiki-walk", "정보형", local, "와이키키 해변과 인터내셔널 마켓플레이스 도보 동선", "칼라카우아 애비뉴 주변의 식사·쇼핑 거점을 해변 입구와 지도에서 연결하세요.", /마켓플레이스|international\s*market|와이키키.*도보/i, [waikiki]],
  ["waikiki-safety", "정보형", local, "와이키키 해변에 가기 전 파도와 입수 안내 확인하는 법", "당일 공식 해양 안전 안내와 현장 경고 표지를 확인하세요.", /파도|입수|해양\s*안전|water\s*conditions/i, [beach]],
];

const hiloPlan: Seed[] = [
  ["hilo-airport", "비교형", flight, "빅아일랜드 동쪽 일정은 힐로 공항과 코나 공항 중 어디가 편할까", "첫 숙소와 화산 국립공원까지 이동, 항공편 시간과 렌터카 반납지를 함께 비교하세요.", /힐로.*코나|코나.*힐로|hilo.*kona|kona.*hilo/i, [volcanoRoutes, hiloAirport]],
  ["hilo-rental", "예약형", local, "힐로 공항 렌터카 픽업과 늦은 도착 때 확인할 조건", "터미널에서 인수 장소, 운영 시간과 타 공항 반납 조건을 업체별로 확인하세요.", /렌터카|rental\s*car/i, [rental]],
  ["hilo-base", "비교형", stay, "힐로 시내와 볼케이노 마을 중 어디에 숙소를 잡을까", "시장·식당 이용과 화산 공원에 일찍 들어가기 쉬운 위치를 여행 일정에 맞춰 비교하세요.", /숙소|호텔|where\s*to\s*stay/i, [hilo, volcanoRoutes]],
  ["hilo-volcano", "정보형", local, "힐로에서 하와이 화산 국립공원 당일치기 동선", "힐로 출발 후 공원 입구, 주차와 공원 내부 이동 방법을 따로 정리하세요.", /화산\s*국립공원|volcanoes\s*national\s*park/i, [volcanoRoutes]],
  ["hilo-volcano-fees", "예약형", action, "화산 국립공원 입장료와 패스: 렌터카 여행 전 확인할 것", "차량 입장과 개인 입장의 비용 기준, 이용 가능한 패스와 휴무·공사 공지를 확인하세요.", /(?:화산|volcano).*(?:입장료|fees|pass|패스)/i, [volcano]],
  ["hilo-eruption", "정보형", action, "킬라우에아 분화 관람 여부와 당일 통제 확인", "관측 가능 여부를 보장하지 말고 국립공원 공지와 출입 제한을 확인하는 순서를 알려 주세요.", /킬라우에아|kilauea|분화|eruption/i, [volcano]],
  ["hilo-waterfalls", "비교형", action, "힐로 레인보우 폭포와 아카카 폭포: 시간과 걷는 길 비교", "주차에서 전망대까지 걸리는 시간, 계단과 우천 통제를 비교하세요.", /레인보우|아카카|rainbow\s*falls|akaka/i, [rainbow, akaka]],
  ["hilo-boiling-pots", "정보형", action, "힐로 볼링포츠 전망대 주차와 와일루쿠 강 우천 통제", "레인보우 폭포와 다른 접근로, 당일 통제와 공식 안전 안내를 확인하세요.", /볼링\s*포츠|boiling\s*pots/i, [rainbow]],
  ["hilo-botanical-ticket", "예약형", action, "힐로 하마쿠아 열대식물원 입장권과 마지막 입장 시간", "식물원 공식 판매 창구, 방문일 마지막 입장과 어린이 조건을 확인하세요.", /힐로.*식물원|tropical\s*botanical/i, [botanical]],
  ["hilo-maunakea-tour", "예약형", action, "힐로 출발 마우나케아 투어 예약 전 연령·허가 조건", "운영사 허가 여부와 방문자센터·정상 접근 차이를 확인하세요. 아동 동반 시 대학 안전 안내와 업체 제한을 함께 대조하세요.", /마우나\s*케아|mauna\s*kea/i, [maunakea, maunakeaSafety]],
  ["hilo-market", "정보형", local, "힐로 파머스마켓은 어느 날 가면 좋을까", "큰 장이 열리는 날과 일반 운영일을 구분하고 행사 변경을 확인하세요.", /파머스\s*마켓|farmers?\s*market/i, [market]],
  ["hilo-gardens", "정보형", local, "릴리우오칼라니 정원과 바니안 드라이브 산책 동선", "베이프런트 쪽 숙소에서 출발하는 산책 경로와 쉬어 갈 곳을 지도에 표시하세요.", /릴리우|liliuokalani|바니안|banyan/i, [gardens]],
  ["hilo-rain", "비교형", action, "힐로 비 오는 날: 이밀로아 천문센터와 박물관 선택", "아이 동반 여부, 실내 체류 시간, 당일 운영과 예약 조건을 기관별로 확인하세요.", /비\s*오는|우천|rainy|박물관|imiloa|천문/i, [hilo]],
  ["hilo-snorkel", "정보형", action, "힐로 리처드슨 비치에서 물놀이 전 확인할 것", "동쪽 해변의 공식 안전 정보와 당일 파도, 가족별 장비 필요 여부를 점검하세요.", /리처드슨|richardson|힐로.*스노클/i, [beaches]],
  ["hilo-hamakua", "정보형", budget, "힐로에서 하마쿠아 해안으로 이어지는 반나절 동선", "힐로 출발 후 아카카 폭포와 해안 방향의 순서를 지도에서 확인하고 되돌아오는 시간을 계산하세요.", /하마쿠아|hamakua/i, [island, akaka]],
  ["hilo-restday", "정보형", budget, "힐로에 늦게 도착하는 날 시내 장보기와 다음 날 준비", "도착 당일 렌터카 인수와 식사를 마치고, 이른 국립공원 출발을 위해 식수와 간식을 준비할 곳을 정리하세요.", /힐로.*장보기|hilo.*grocery/i, [hilo, rental]],
];

const hawaiiPlan: Seed[] = [
  ["hawaii-islands", "비교형", choice, "첫 하와이 여행에서 와이키키만 갈지 힐로까지 갈지", "오아후 해변 여정과 빅아일랜드 화산·자연 여정의 우선순위를 비교하세요.", /와이키키.*힐로|힐로.*와이키키|oahu.*big\s*island/i, [oahu, hilo]],
  ["hawaii-order", "비교형", budget, "와이키키 먼저 갈까 힐로 먼저 갈까: 숙박일과 이동일 배분", "장거리 도착 시간, 섬 이동일, 반납·체크인 때문에 줄어드는 체험 시간을 비교하세요.", /여행\s*순서|동선|며칠/i, [airport, hiloAirport]],
  ["hawaii-transfer", "예약형", flight, "호놀룰루에서 힐로로 넘어가는 항공권과 수하물 연결", "한 예약과 분리 발권의 짐 연결 여부, 수하물 표의 최종 목적지와 환승 여유를 확인하세요.", /섬\s*이동|하와이.*국내선|interisland|호놀룰루.*힐로/i, [hiloAirport]],
  ["hawaii-cars", "비교형", budget, "렌터카를 와이키키와 힐로에서 각각 빌릴지 결정하는 법", "와이키키 대중교통과 힐로 공원 이동을 기준으로 주차·보험·반납 비용을 나눠 보세요.", /하와이.*렌터카|hawaii.*rental/i, [oahu, rental, volcanoRoutes]],
  ["hawaii-packing", "정보형", "출발 전 준비", "와이키키 해변과 화산 국립공원을 한 여행에 넣을 때 챙길 것", "해변 복장과 고지대 기온 대응, 걷는 신발과 섬 이동 수하물 기준을 따로 정리하세요.", /하와이.*(?:옷차림|준비물)|hawaii.*pack/i, [beach, volcano]],
];

waikikiPlan.push(
  ["waikiki-hanauma-backup", "정보형", local, "하나우마 베이 예약을 놓친 날 와이키키 가족 일정 바꾸기", "현장 입장 가능 여부를 공식 안내에서 확인하고, 입장이 어려울 때 이동 시간을 줄이는 해변 대안을 비교하세요.", /하나우마.*(?:매진|실패|현장)|hanauma.*walk.in/i, [hanauma, beach]],
  ["waikiki-utv-driver", "비교형", action, "쿠알로아 UTV 직접 운전과 가이드 운전 중 우리 일행에 맞는 방식", "운전자 요건과 차량별 탑승 인원, 일행이 한 차량에 탈 수 있는지 비교하세요.", /utv.*(?:직접|가이드|ride.along)|쿠알로아.*운전/i, [kualoa, guide("쿠알로아랜치 가이드 운전 상품", "https://www.kualoa.com/tours-and-activities/utv-raptor-ride-along-tour")]],
);
hiloPlan.push(
  ["hilo-wailuku-both", "예약형", action, "레인보우 폭포와 볼링포츠를 같은 날 볼 때 입장권을 두 번 사야 할까", "두 방문 지점이 같은 주립공원에 속하는지, 방문일의 입장권과 차량 비용 적용 범위를 확인하세요.", /레인보우.*볼링|rainbow.*boiling/i, [rainbow]],
  ["hilo-split-evening", "정보형", budget, "마우나케아 별 보기 팀과 쉬고 싶은 팀의 힐로 저녁 일정 나누기", "별 보기 참가 여부를 먼저 정하고, 방문자센터 공식 안내와 가족별 복귀 시간을 기준으로 저녁 일정을 짜세요.", /마우나케아.*별|힐로.*별\s*보기|maunakea.*stargazing/i, [guide("하와이대 마우나케아 별 보기 안내", "https://hilo.hawaii.edu/maunakea/visitor-information/stargazing.php"), hilo]],
);

const plans: Record<string, Seed[]> = { 하와이: hawaiiPlan, 와이키키: waikikiPlan, 힐로: hiloPlan };
const planningKeywords: Record<string, string> = {
  "waikiki-hanauma-backup": "하나우마 베이 예약 실패 와이키키 대안",
  "waikiki-utv-driver": "쿠알로아 UTV 직접 운전 가이드 운전 비교",
  "hilo-wailuku-both": "레인보우 폭포 볼링포츠 주립공원 입장권",
  "hilo-split-evening": "힐로 마우나케아 별 보기 가족 저녁 일정",
  "waikiki-airport": "와이키키 공항 이동 셔틀 버스 택시",
  "waikiki-beach": "와이키키 아이와 물놀이 쿠히오 포트 드러시",
  "waikiki-stay": "와이키키 숙소 위치 해변 쿠히오 애비뉴",
  "waikiki-diamond": "와이키키 다이아몬드 헤드 입장 주차 예약",
  "waikiki-hanauma": "하나우마 베이 와이키키 픽업 입장권",
  "waikiki-surf": "와이키키 서핑 강습 아동 조건",
  "waikiki-kualoa": "쿠알로아랜치 UTV 랩터 와이키키 셔틀 아동 예약",
  "waikiki-canoe": "와이키키 아웃리거 카누 가족 체험",
  "waikiki-zoo": "와이키키 동물원 수족관 아이와 비교",
  "waikiki-trolley": "와이키키 알라모아나 트롤리 버스",
  "waikiki-pearl": "와이키키 진주만 USS 애리조나 예약",
  "waikiki-palace": "이올라니 궁전 도슨트 오디오 투어 예약",
  "waikiki-aquarium-ticket": "와이키키 수족관 입장권 어린이 요금",
  "waikiki-north": "와이키키 노스쇼어 당일치기 렌터카 투어",
  "waikiki-walk": "와이키키 해변 인터내셔널 마켓플레이스 도보",
  "waikiki-safety": "와이키키 해변 파도 입수 안전",
  "hilo-airport": "힐로 코나 공항 빅아일랜드 일정 비교",
  "hilo-rental": "힐로 공항 렌터카 픽업 늦은 도착",
  "hilo-base": "힐로 숙소 볼케이노 마을 비교",
  "hilo-volcano": "힐로 화산 국립공원 당일치기 동선",
  "hilo-volcano-fees": "하와이 화산 국립공원 입장료 차량 패스",
  "hilo-eruption": "힐로 킬라우에아 분화 공원 통제",
  "hilo-waterfalls": "힐로 레인보우 폭포 아카카 폭포 비교",
  "hilo-boiling-pots": "힐로 볼링포츠 전망대 와일루쿠 강 우천",
  "hilo-botanical-ticket": "힐로 하마쿠아 열대식물원 입장권",
  "hilo-maunakea-tour": "힐로 마우나케아 투어 예약 연령 제한",
  "hilo-market": "힐로 파머스마켓 큰 장 운영일",
  "hilo-gardens": "릴리우오칼라니 정원 바니안 드라이브 산책",
  "hilo-rain": "힐로 비 오는 날 이밀로아 박물관",
  "hilo-snorkel": "힐로 리처드슨 비치 물놀이",
  "hilo-hamakua": "힐로 하마쿠아 해안 반나절 일정",
  "hilo-restday": "힐로 늦은 도착 시내 장보기",
  "hawaii-islands": "하와이 첫 여행 와이키키 힐로 비교",
  "hawaii-order": "와이키키 힐로 여행 순서 숙박일",
  "hawaii-transfer": "호놀룰루 힐로 섬 이동 항공권 수하물",
  "hawaii-cars": "하와이 와이키키 힐로 렌터카 비교",
  "hawaii-packing": "하와이 해변 화산 국립공원 준비물",
};

export function hawaiiPlanningKeyword(topicId: string) {
  return topicId.startsWith("evidence-place-") ? planningKeywords[topicId.slice("evidence-place-".length)] : undefined;
}

export function buildHawaiiPlaceTopics(region: string, signals: SearchSignal[] = []) {
  return (plans[region.trim()] ?? []).map(([id, kind, stage, title, note, matcher, evidence]) => {
    const search = signals.find(signal => matcher.test(signal.keyword));
    return { id: "evidence-place-" + id, title, kind, stage, status: "예정" as const, note, evidence, search, keyword: search?.keyword ?? planningKeywords[id] };
  });
}
