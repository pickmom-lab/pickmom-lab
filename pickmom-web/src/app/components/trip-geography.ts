const codes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK";

const regionNames = new Intl.DisplayNames("ko", { type: "region" });
const labels: Record<string, string> = { US: "미국", GB: "영국", KR: "대한민국", TW: "대만", CZ: "체코", TR: "튀르키예" };

export const countryLabel = (code: string) => labels[code] ?? regionNames.of(code) ?? code;
export const countryOptions = codes.split(" ").map(countryLabel).sort((a, b) => a.localeCompare(b, "ko"));

const commonRegions: Record<string, string[]> = {
  VN: ["나트랑", "냐짱", "푸꾸옥", "다낭", "하노이", "호찌민", "호치민"],
  AU: ["시드니", "멜버른", "골드코스트", "브리즈번", "퍼스"],
  US: ["하와이", "호놀룰루", "뉴욕", "로스앤젤레스", "샌프란시스코", "라스베이거스"],
  FR: ["파리", "니스", "리옹", "마르세유"], GB: ["런던", "에든버러", "맨체스터"],
  IT: ["로마", "피렌체", "베네치아", "밀라노", "나폴리"], ES: ["바르셀로나", "마요르카", "팔마", "마드리드", "세비야"],
  PT: ["리스본", "포르투"], CH: ["취리히", "인터라켄", "루체른", "제네바"], AT: ["빈", "비엔나", "잘츠부르크"],
  DE: ["베를린", "뮌헨", "프랑크푸르트"], CZ: ["프라하"], HU: ["부다페스트"], NL: ["암스테르담"],
  GR: ["아테네", "산토리니"], HR: ["두브로브니크", "자그레브"], BE: ["브뤼셀", "브뤼허"],
  DK: ["코펜하겐"], NO: ["오슬로", "베르겐"], SE: ["스톡홀름"], FI: ["헬싱키"], IS: ["레이캬비크"],
  JP: ["오사카", "도쿄", "후쿠오카", "삿포로", "오키나와"], TH: ["방콕", "푸껫", "푸켓", "치앙마이"],
  ID: ["발리", "자카르타"], TW: ["타이베이", "가오슝"], SG: ["싱가포르"], KR: ["제주", "부산", "서울"],
  CA: ["밴쿠버", "토론토", "몬트리올"], NZ: ["오클랜드", "퀸스타운"], PH: ["세부", "보라카이", "마닐라"],
};

const normalize = (value: string) => value.trim().normalize("NFKC").toLocaleLowerCase("ko").replace(/\s+/g, "");
const itineraryWord = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase();
const hawaiiPlaces = new Map([
  ["와이키키", "와이키키"], ["waikiki", "와이키키"],
  ["힐로", "힐로"], ["hilo", "힐로"],
  ["호놀룰루", "호놀룰루"], ["honolulu", "호놀룰루"],
  ["마우이", "마우이"], ["maui", "마우이"],
  ["카우아이", "카우아이"], ["kauai", "카우아이"],
  ["코나", "코나"], ["kona", "코나"],
  ["오아후", "오아후"], ["oahu", "오아후"],
]);

export function recognizeHawaiiRoute(input: string) {
  const words = itineraryWord(input).split(/[\s,\/·>→]+/).filter(Boolean);
  if (words[0] === "미국" || words[0] === "usa") words.shift();
  if (words[0] === "하와이" || words[0] === "hawaii") words.shift();
  const places = words.map(word => hawaiiPlaces.get(word));
  if (!places.length || places.some(place => !place)) return undefined;
  return { country: "미국", parent: "하와이", places: [...new Set(places.filter((place): place is string => Boolean(place)))] };
}

export function splitTripRegions(value: string) {
  return [...new Map(value.split(/[,，\/·>→;]+/).map(place => place.trim()).filter(Boolean)
    .map(place => [normalize(place), place] as const)).values()];
}

export type TripRoute = { country?: string; parent: string; places: string[]; itinerary?: string[] };

export function parseTripRoute(value: string): TripRoute | undefined {
  const hawaii = recognizeHawaiiRoute(value);
  if (hawaii) return hawaii;
  const split = splitTripRegions(value);
  const words = value.trim().split(/\s+/);
  const names = split.length > 1 ? split : words.length > 1 && words.every(word =>
    countryForWholeProject(word) || knownCountriesForRegion(word).length === 1,
  ) ? [...new Set(words)] : [];
  if (names.length < 2) return;
  const [first, ...rest] = names;
  const wholeCountry = countryForWholeProject(first);
  const places = wholeCountry ? rest : names;
  const known = new Set(places.map(place => knownCountriesForRegion(place)).filter(countries => countries.length === 1).flat());
  const country = wholeCountry ?? (known.size === 1 ? [...known][0] : undefined);
  return { country, parent: country ?? first, places, itinerary: places };
}
const englishRegionNames = new Intl.DisplayNames("en", { type: "region" });
const countryNames = new Map(codes.split(" ").flatMap(code =>
  [countryLabel(code), englishRegionNames.of(code) ?? code].map(name => [normalize(name), countryLabel(code)] as const)));
countryNames.set("한국", "대한민국");
countryNames.set("체코공화국", "체코");
countryNames.set("터키", "튀르키예");

export function notesForTripStop(details: string, place: string, stops: string[]) {
  const byStop = details.split(/[\n,，;]+/).map(part => part.trim()).filter(Boolean);
  const mentioned = stops.filter(stop => byStop.some(part => normalize(part).includes(normalize(stop))));
  if (mentioned.length === 1 && mentioned[0] !== place) return "";
  if (mentioned.length < 2) return details.trim();
  return byStop.filter(part => !stops.some(stop => normalize(part).includes(normalize(stop))) ||
    normalize(part).includes(normalize(place))).join("\n");
}

export function countryForWholeProject(value: string) {
  return countryNames.get(normalize(value));
}
export const suggestedRegions = (country: string) =>
  Object.entries(commonRegions).find(([code]) => countryLabel(code) === country.trim())?.[1] ?? [];

export function knownCountriesForRegion(region: string) {
  return Object.entries(commonRegions).filter(([, names]) => names.some(name => normalize(name) === normalize(region)))
    .map(([code]) => countryLabel(code));
}
