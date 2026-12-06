import type { SearchSignal } from "./travel-topic-evidence";

const koreanCountry = /^(?:대한민국|한국|South Korea|Republic of Korea|Korea)$/i;
const englishPlaces = new Map([
  ["서울", "Seoul"], ["부산", "Busan"], ["제주", "Jeju"], ["제주도", "Jeju"], ["제주시", "Jeju City"],
  ["인천", "Incheon"], ["경주", "Gyeongju"], ["전주", "Jeonju"], ["수원", "Suwon"], ["대구", "Daegu"],
  ["대전", "Daejeon"], ["광주", "Gwangju"], ["울산", "Ulsan"], ["여수", "Yeosu"], ["순천", "Suncheon"],
  ["속초", "Sokcho"], ["강릉", "Gangneung"], ["춘천", "Chuncheon"], ["서귀포", "Seogwipo"],
  ["명동", "Myeongdong"], ["홍대", "Hongdae"], ["강남", "Gangnam"], ["해운대", "Haeundae"],
]);

export function isKoreanTravelDestination(country: string) {
  return koreanCountry.test(country.trim());
}

export function englishKoreaDestination(country: string, region: string) {
  if (!isKoreanTravelDestination(country || region)) return "";
  const name = region.trim().replace(/(?:특별|광역)시$/, "");
  if (koreanCountry.test(name)) return "South Korea";
  return englishPlaces.get(name) ?? (/^[a-z][a-z .'-]+$/i.test(name) ? name : "");
}

export function englishInboundQueries(destination: string) {
  if (!destination) return [];
  return [
    destination + " travel itinerary",
    "where to stay in " + destination,
    "things to do in " + destination,
    destination + " airport transfer",
    destination + " train pass",
    destination + " travel esim",
    destination + " day tours",
    destination + " attractions tickets",
  ];
}

export function isInboundTravelSuggestion(keyword: string, place: string) {
  if (!place) return false;
  const value = keyword.toLowerCase();
  const aliases = place === "South Korea" ? ["south korea", "korea"] : [place.toLowerCase()];
  const includesPlace = aliases.some(alias => (" " + value.replace(/[^a-z]+/g, " ") + " ").includes(" " + alias.replace(/[^a-z]+/g, " ") + " "));
  return includesPlace &&
    !/\b(north korea|reddit|youtube|tiktok)\b/.test(value) &&
    /\b(travel|trip|itinerary|where to stay|hotels?|things to do|airports?|transfer|trains?|pass|esim|tours?|tickets?|attractions?|transport|subway|visit|visa|day trips?)\b/.test(value);
}

export function shoppingTravelKeywords(region: string, hotel: string, domestic: boolean) {
  const place = region.trim();
  if (!place) return [];
  const stay = hotel.trim();
  const terms = [
    stay ? (stay.includes(place) ? stay : place + " " + stay) + " 숙박" : place + " 호텔",
    place + (domestic ? " 여행 패스" : " 패키지여행"),
    place + (domestic ? " 체험" : " 현지투어"),
    place + " 입장권",
    place + (domestic ? " 공항버스" : " 공항 픽업"),
  ];
  return [...new Set(terms.map(term => term.slice(0, 150)))];
}

export function parseShoppingTravelClicks(payload: unknown, requested: string[]): SearchSignal[] | undefined {
  if (!payload || typeof payload !== "object" || !("results" in payload) || !Array.isArray(payload.results)) return undefined;
  const allowed = new Set(requested);
  const matched = new Set<string>();
  for (const row of payload.results) {
    if (!row || !allowed.has(row.title) || !Array.isArray(row.keyword) || row.keyword.length !== 1 || row.keyword[0] !== row.title || !Array.isArray(row.data)) continue;
    if (row.data.some((point: { ratio?: unknown } | null) =>
      typeof point?.ratio === "number" && Number.isFinite(point.ratio) && point.ratio > 0 && point.ratio <= 100)) {
      matched.add(row.title);
    }
  }
  return [...matched].map(keyword => ({ keyword, provider: "naver-shopping" }));
}
