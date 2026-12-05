import type { Trip } from "./travel-plan";

type BookingSeed = [id: string, hotelMatch: string, title: string, focus: string, url: string, stage?: string];

// Official product pages confirm the products exist. No dated prices, inventory or affiliate links are stored.
const catalog: Record<string, BookingSeed[]> = {
  phuquoc: [
    ["pullman-family","풀만|pullman","풀만 푸꾸옥 프리미엄 패밀리 스위트룸, 킹룸과 트윈룸은 어떻게 나뉠까","공식 2침실 배치와 할리우드 트윈 연결 옵션, 여행 구성원이 같은 객실에 들어가는지 확인하세요.","https://pullmanphuquoc.com/rooms/premium-family-suite-room/"],
    ["pullman-executive","풀만|pullman","풀만 푸꾸옥 이그제큐티브 패밀리 스위트, 킹 1개와 트윈 2개로 어떻게 잘까","취침 인원과 침대 배치를 대조하고, 별도 거실과 엑스트라베드 요청 조건을 확인하세요.","https://pullmanphuquoc.com/rooms/executive-family-suite/"],
    ["pullman-cabana","풀만|pullman","풀만 푸꾸옥 카바나 풀 액세스, 1층 데크에서 수영장으로 바로 나갈까","예약한 객실의 층, 1층 데크와 위층 발코니의 접근 차이, 추가 침대 조건을 확인하세요.","https://pullmanphuquoc.com/rooms/cabana-pool-access/"],
    ["pullman-premium-king","풀만|pullman","풀만 푸꾸옥 프리미엄 디럭스 킹 오션뷰, 바다 전망과 킹베드 조건","실제 예약 옵션의 전망 표기, 킹베드와 일행의 객실 정원, 여행일 조식 요금제를 확인하세요.","https://pullmanphuquoc.com/rooms/premium-deluxe-king-ocean-view/"],
    ["pullman-ocean-suite","풀만|pullman","풀만 푸꾸옥 스위트 오션뷰, 발코니와 라운지 혜택은 어디까지 포함될까","선택한 요금에서 이용 가능한 라운지, 이용 인원과 시간, 전망 방향을 확인하세요.","https://pullmanphuquoc.com/rooms/suite-ocean-view/"],
    ["pullman-villa","풀만|pullman","풀만 푸꾸옥 비치프런트 풀빌라, 킹베드 두 객실과 전용 수영장 구성","2침실의 실제 정원, 일행의 별도 침대 필요 여부, 아동 동반 시 수영장 이용 조건을 확인하세요.","https://pullmanphuquoc.com/rooms/beachfront-pool-villa/"],
  ],
  mallorca: [
    ["almudaina-double","알무다이나|almudaina","알무다이나 더블룸, 팔마 구시가지에 묵을 때 더블·트윈 고르는 법","침대 요청이 확정인지, 조식 포함 총액과 호텔에서 구시가지 주요 관광지까지 도보 시간을 확인하세요.","https://www.hotelalmudaina.com/en/habitaciones/doble"],
    ["almudaina-superior","알무다이나|almudaina","알무다이나 슈페리어룸, 팔마 대성당이 보이는 테라스와 2인 요금","예약 화면에서 테라스와 전망, 체크인 날짜의 2인 총액을 확인하세요.","https://www.hotelalmudaina.com/en/habitaciones"],
    ["nixe-classic","닉세|니세|nixe","닉세 팰리스 클래식 시뷰, 칼라 마요르 해변 앞에서 묵을 때 객실 전망","클래식 시뷰의 객실별 바다 전망과 투숙일의 조식 포함 여부를 확인하세요.","https://www.hotelmallorcanixepalace.com/en/rooms/classic-sea-view-18309/"],
    ["nixe-premium","닉세|니세|nixe","닉세 팰리스 프리미엄 시뷰, 바깥 공간을 쓸 수 있는 바다 전망 객실","프리미엄 시뷰의 발코니·테라스 상세와 클래식 시뷰 대비 요금 차이를 확인하세요.","https://www.hotelmallorcanixepalace.com/en/rooms/"],
    ["jumeirah-port","주메이라|쥬메이라|jumeirah","주메이라 마요르카 포르트 데 소예르 뷰 주니어 스위트, 셔틀과 조식 조건","항구 셔틀 운영 시간, 침대 요청 가능 여부, 예약 요금제의 조식 포함 여부를 대조하세요.","https://www.jumeirah.com/en/stay/mallorca/jumeirah-mallorca/accommodation/junior-suite-port-soller-view?roomcode=k1jmv"],
    ["iberostar-sea","이베로스타|iberostar","이베로스타 플라야 데 팔마 시뷰 더블룸, 정면 바다 전망과 발코니 조건","선택한 객실 이름이 Sea View Double인지 확인하고, 객실의 전망과 같은 날 조식 포함 총액을 확인하세요.","https://www.iberostar.com/en/hotels/majorca/iberostar-playa-de-palma?offer=4713"],
    ["zafiro-swim","자피로|사피로|zafiro","자피로 팰리스 알쿠디아 주니어 스윔업 스위트, 테라스에서 수영장으로 바로 갈 수 있나","테라스에서 연결된 수영장의 이용 시기, 아동 동반 규정과 실제 투숙 정원을 확인하세요.","https://www.zafirohotels.com/en/zafiro-palace-alcudia/suites/"],
    ["cap-rocat","캅 로캇|캡 로캇|캡로캇|cap rocat","캡 로캇 더블 포르탈레사, 성인 전용 요새 호텔의 객실과 식사 조건","성인 전용 정책, 객실 위치, 식사 요금과 변경 조건을 확인하세요.","https://caprocat.com/en"],
    ["albufera-sea","알부페라|albufera","이베로스타 알부페라 플라야 시뷰 프리미엄 더블, 올인클루시브 식사 범위","선택한 요금제의 식당·음료 포함 범위와 해변 이동 동선을 확인하세요.","https://www.iberostar.com/en/hotels/majorca/iberostar-selection-albufera-playa/"],
    ["soller","","소예르 기차·트램 왕복권, 팔마에서 항구까지 하루에 다녀오는 시간표","같은 날 첫 기차와 마지막 귀환 편, 트램 연결과 승차 위치를 확인하세요.","https://trendesoller.com/eng/train-ticket","현지 액티비티"],
  ],
  barcelona: [
    ["h10-catedral","h10|에이치텐","H10 매디슨 클래식 카테드랄, 고딕 지구 대성당이 보이는 객실 예약","공식 객실명과 전망 방향, 조식 포함 요금과 밤 도착 시 체크인 조건을 확인하세요.","https://www.h10hotels.com/en/barcelona-hotels/h10-madison/rooms"],
    ["h10-triple","h10|에이치텐","H10 매디슨 클래식 바르셀로나 트리플, 성인 3명 침대는 어떻게 배치될까","공식 트리플 객실의 실제 침대와 소파베드 구성, 3명 총액을 확인하세요.","https://www.h10hotels.com/en/barcelona-hotels/h10-madison/rooms"],
    ["catalonia-double","카탈로니아|catalonia","카탈로니아 카테드랄 더블룸, 바르셀로나 구시가지 도보 일정에 맞는 숙소","호텔에서 걸어갈 수 있는 곳과 공항에서 큰 짐을 들고 이동할 때의 하차 위치를 확인하세요.","https://www.cataloniahotels.com/en/hotel/catalonia-catedral"],
    ["jazz-superior","재즈|jazz","호텔 재즈 슈페리어 더블룸, 카탈루냐 광장 근처 고층 객실과 주차 조건","거리 방향 객실의 소음과 전망, 렌터카가 있을 때 호텔 주차 가능 여부와 비용을 확인하세요.","https://www.hoteljazz.com/en/superior-double"],
    ["jazz-family","재즈|jazz","호텔 재즈 패밀리 디럭스, 성인 3명 또는 가족이 한 객실에 묵을 때","트리플과 가족 숙박 각각의 허용 인원, 추가 침대와 조식 인원을 예약 화면에서 확인하세요.","https://www.hoteljazz.com/en/rooms"],
    ["sercotel-view","세르코텔|sercotel|로세욘","세르코텔 로세욘 클래식 더블 뷰, 객실에서 사그라다 파밀리아가 보이는 방","일반 더블이 아닌 전망 지정 객실인지, 층과 전망 방향을 확인하세요.","https://www.sercotelhoteles.com/en/hotel-rosellon"],
    ["majestic-city","마제스틱|majestic","마제스틱 바르셀로나 시티뷰 주니어 스위트, 파세이그 데 그라시아 일정에 맞을까","객실 전망과 체크인 시간, 시내 주요 일정까지 도보와 대중교통 접근성을 확인하세요.","https://majestichotelgroup.com/en/barcelona/hotel-majestic"],
    ["sagrada-tower","","사그라다 파밀리아 탑 포함 입장권, 입장 시간과 내려오는 계단 확인","선택할 탑과 예약 시간, 엘리베이터와 도보 하강 조건, 기상으로 닫힐 때의 정책을 확인하세요.","https://sagradafamilia.org/en/sagrada-familia-and-tower","현지 액티비티"],
    ["guell","","구엘 공원 일반 입장권, 예약 시간에 맞춰 어느 입구로 갈까","예약한 시간과 가까운 입구를 확인하고 가우디 하우스 박물관 포함 여부를 별도로 확인하세요.","https://parkguell.barcelona/en/buy-tickets/","현지 액티비티"],
    ["batllo","","카사 바트요 블루 입장권, 기본권으로 볼 수 있는 구역과 오디오 가이드","예약 시간과 블루 티켓 포함 구역·오디오 가이드를 확인하세요.","https://www.casabatllo.es/en/online-tickets/visit-casa-batllo/","현지 액티비티"],
  ],
};

function regionKey(region: string) {
  const value = region.trim().normalize("NFKD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase();
  if (/^(마요르카|mallorca|팔마|palma de mallorca)$/.test(value)) return "mallorca";
  if (/^(바르셀로나|barcelona)$/.test(value)) return "barcelona";
  if (/^(푸꾸옥|phu\s*quoc)$/.test(value)) return "phuquoc";
}

export function buildVerifiedStayComparison(trip: Trip) {
  const key = regionKey(trip.region);
  if (trip.hotel.trim() && !(key === "phuquoc" && /풀만|pullman/i.test(trip.hotel))) return [];
  const pair = key === "mallorca" ? ["almudaina-double", "nixe-classic"] : key === "barcelona" ? ["h10-catedral", "sercotel-view"] : key === "phuquoc" && trip.hotel.trim() ? ["pullman-family", "pullman-executive"] : [];
  const entries = key ? catalog[key].filter(([id]) => pair.includes(id)) : [];
  if (entries.length !== 2) return [];
  const mallorca = key === "mallorca";
  const title = mallorca
    ? "팔마 구시가지 알무다이나 더블룸 vs 칼라 마요르 닉세 팰리스 시뷰, 2박 동선과 총액"
    : key === "phuquoc"
      ? "풀만 푸꾸옥 프리미엄 vs 이그제큐티브 패밀리 스위트, 침대 배치와 가족 총액"
      : "H10 매디슨 대성당 뷰 vs 세르코텔 로세욘 사그라다 파밀리아 뷰, 어디에 묵을까";
  const note = "같은 숙박일과 인원으로 객실 전망, 조식 포함 총액, 취소 조건과 주요 일정까지의 이동 시간을 비교하세요.";
  return [{
    id: "booking-comparison-" + key, title, keyword: trip.region + " " + title, stage: "숙소 예약",
    kind: "비교형" as const, status: "예정" as const, generated: true as const, note, reviewFocus: note,
    evidence: entries.map(entry => ({ url: entry[4], title: "공식 객실 안내" })),
  }];
}

export function buildVerifiedBookingTopics(trip: Trip, hasChildren: boolean) {
  const key = regionKey(trip.region);
  const hotel = trip.hotel.trim();
  const entries = key ? catalog[key].filter(([id, hotelMatch]) => (id !== "cap-rocat" || !hasChildren) &&
    (!hotel || Boolean(hotelMatch && new RegExp(hotelMatch, "i").test(hotel)))) : [];
  const prefer = ([id]: BookingSeed) => /family|triple/.test(id) ? Number(hasChildren || trip.travelers.includes("부모님이랑") || trip.travelers.includes("성인 3인 이상") || trip.travelers.includes("대가족")) : Number(!hasChildren);
  return [...entries].sort((a, b) => prefer(b) - prefer(a)).map(([id, , title, focus, url, stage = "숙소 예약"]) => ({
    id: "booking-" + id, title, keyword: trip.region + " " + title.split(",")[0], stage,
    kind: "예약형" as const, status: "예정" as const, generated: true as const,
    note: focus, reviewFocus: focus, evidence: [{ url, title: "공식 상품 안내" }],
  }));
}

