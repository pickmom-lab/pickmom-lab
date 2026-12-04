"use client";

import { useEffect, useMemo, useState } from "react";

type TravelMode = "자유여행" | "에어텔" | "패키지" | "아직 미정";
type TopicStatus = "아이디어" | "작성 예정" | "작성 시작" | "발행 완료" | "제외";
type TopicKind = "검색 유입형" | "비교·구매형" | "할인·특가형" | "경험·정보형";

type TopicPerformance = { views: number; clicks: number; bookings: number; revenue: number; postUrl?: string; updatedAt?: string };

type TravelTopic = {
  id: string;
  title: string;
  keyword: string;
  kind: TopicKind;
  intent: string;
  affiliate: string;
  basis: string;
  status: TopicStatus;
  performance?: TopicPerformance;
};

type TravelSeries = {
  id: string;
  destination: string;
  season: string;
  companions: string[];
  travelMode: TravelMode;
  notes: string;
  topics: TravelTopic[];
  createdAt: string;
};

type Props = {
  onSelectTopic: (topic: { title: string; keyword: string; purpose: string; researchBrief: string }) => void;
};

const STORAGE_KEY = "pickmom-travel-series-v1";
const companionOptions = ["가족", "부모님 동반", "부부·커플", "성인 3인 이상", "대가족", "혼자"];
const companionGroupSizes: Record<string, string> = {
  "가족": "약 4인 (성인 2명·어린이 2명)",
  "부모님 동반": "약 6~7인 (성인 4명·아동 2명 기준)",
  "부부·커플": "성인 2인",
  "성인 3인 이상": "성인 3인 이상",
  "대가족": "8인 이상",
  "혼자": "1인",
};

function normalizeCompanions(companions: string[]) {
  return [...new Set(companions.map((item) => item === "아이 동반" ? "가족" : item === "친구" ? "성인 3인 이상" : item))];
}

function describeCompanions(companions: string[]) {
  return normalizeCompanions(companions)
    .map((item) => companionGroupSizes[item] ? `${item} · ${companionGroupSizes[item]}` : item)
    .join(" / ");
}
const modeOptions: TravelMode[] = ["아직 미정", "자유여행", "에어텔", "패키지"];

function makeTopics(destination: string, selectedCompanions: string[], notes: string, travelMode: TravelMode): TravelTopic[] {
  const place = destination.trim();
  const companions = normalizeCompanions(selectedCompanions);
  const group = companions.join("·");
  const visited = travelMode !== "아직 미정";
  const comparisons: Array<[string,string]> = travelMode === "자유여행"
    ? [[`${place} 자유여행 vs 에어텔, 항공·호텔 따로 예약하는 것과 비교`, "자유여행 에어텔 비교"], [`${place} 자유여행 vs 패키지, 일정·비용·편의성 비교`, "자유여행 패키지 비교"]]
    : travelMode === "에어텔"
    ? [[`${place} 에어텔 vs 자유여행, 항공·호텔 예약 방식 비교`, "에어텔 자유여행 비교"], [`${place} 에어텔 vs 패키지, 일정과 포함사항 비교`, "에어텔 패키지 비교"]]
    : travelMode === "패키지"
    ? [[`${place} 패키지여행 vs 자유여행, 일정·식사·추가 비용 비교`, "패키지 자유여행 비교"], [`${place} 패키지 vs 에어텔, 여행 편의와 포함사항 비교`, "패키지 에어텔 비교"]]
    : [[`${place} 자유여행 vs 에어텔 vs 패키지, 여행 방식별 장단점 비교`, "자유여행 에어텔 패키지 비교"], [`${place} 처음 가는 여행, 자유여행과 패키지 선택 기준`, "여행 방식 선택"]];
  const topics: Array<Omit<TravelTopic,"id"|"status">> = [
    {title:`${place} 여행 준비 가이드, 항공권부터 교통·준비물까지`,keyword:`${place} 여행 준비`,kind:"검색 유입형",intent:"여행 계획·준비 정보 탐색",affiliate:"항공·교통·투어",basis:"공식 자료 조사 필요"},
    {title:`${place} 여행하기 좋은 시기, 월별 날씨와 성수기 비교`,keyword:`${place} 여행하기 좋은 시기`,kind:"검색 유입형",intent:"여행 시기 결정",affiliate:"항공·숙소",basis:"기상·관광 공식 자료 확인"},
    {title:`${place} 호텔과 리조트 비교, 위치·객실·조식 기준으로 고르기`,keyword:`${place} 호텔 리조트 비교`,kind:"비교·구매형",intent:"숙소 후보 비교·예약",affiliate:"호텔 예약",basis:"공식 객실·요금 조건 확인"},
    {title:`${place} 숙소 예약 전 확인할 것, 취소·환불·조식 조건 정리`,keyword:`${place} 숙소 예약`,kind:"비교·구매형",intent:"숙소 결제 전 불안 해소",affiliate:"호텔 예약",basis:"예약처별 약관 확인"},
    {title:`${place} 여행 경비, 항공·숙소·식비·교통비 항목별 정리`,keyword:`${place} 여행 경비`,kind:"검색 유입형",intent:"여행 총비용 파악",affiliate:"항공·호텔·투어",basis:"조회일 기준 가격 조사 필요"},
    {title:`${place} 여행 예약 할인 혜택, 쿠폰·카드·프로모션 확인하기`,keyword:`${place} 여행 할인`,kind:"할인·특가형",intent:"할인 적용 후 예약 결정",affiliate:"호텔·항공·여행 상품",basis:"실제 적용 조건과 확인일 필수"},
    {title:`${place} 호텔 할인 프로모션, 예약 사이트별 혜택 비교`,keyword:`${place} 호텔 할인`,kind:"할인·특가형",intent:"숙소 할인·쿠폰 탐색",affiliate:"호텔 예약",basis:"동일 날짜·객실 조건 비교 필요"},
    {title:`${place} 여행 패키지 특가, 최종 결제액과 포함사항 비교하기`,keyword:`${place} 패키지 특가`,kind:"할인·특가형",intent:"패키지 상품 가격 비교",affiliate:"여행사 패키지",basis:"판매가·출발일·추가 비용 확인"},
    {title:`${place} 공항에서 숙소까지 이동 방법, 픽업·택시·대중교통 비교`,keyword:`${place} 공항 픽업`,kind:"비교·구매형",intent:"현지 이동 수단 선택·예약",affiliate:"공항 픽업·교통",basis:"공식 교통 정보와 예약 조건 확인"},
    ...comparisons.map(([title,keyword])=>({title,keyword:`${place} ${keyword}`,kind:"비교·구매형" as TopicKind,intent:"여행 방식 비교·선택",affiliate:"항공·호텔·패키지",basis:"동일 일정·인원 조건으로 비교 필요"}))
  ];
  const additionalTopics: Array<Omit<TravelTopic,"id"|"status">> = [
    {title:`${place} 공항에서 시내·호텔 이동 방법, 택시·픽업·셔틀 비교`,keyword:`${place} 공항 이동`,kind:"비교·구매형",intent:"도착 후 이동수단 선택·예약",affiliate:"공항 픽업·차량",basis:"공항 공식 교통 안내와 예약 조건 확인"},
    {title:`${place} 공항 픽업 예약 방법, 전용차량 가격과 이용 조건`,keyword:`${place} 공항 픽업 예약`,kind:"비교·구매형",intent:"공항 이동 서비스 예약",affiliate:"공항 픽업·전용차량",basis:"인원·짐·도착 시간별 실제 요금 확인"},
    {title:`${place} 택시와 차량 호출 앱 이용법, 요금·결제·주의사항`,keyword:`${place} 택시 이용 방법`,kind:"검색 유입형",intent:"현지 교통 이용법 탐색",affiliate:"차량 호출·교통",basis:"현지 공식 앱과 교통 안내 확인"},
    {title:`${place} 여행 번역 앱 활용법, 식당·택시에서 쓰는 표현`,keyword:`${place} 번역 앱`,kind:"검색 유입형",intent:"언어 장벽과 의사소통 해결",affiliate:"여행 앱·통신",basis:"앱 기능과 현지 사용 가능 언어 확인"},
    {title:`${place} 한국어 가능 기사·가이드 예약, 일반 택시와 비교`,keyword:`${place} 한국어 기사 예약`,kind:"비교·구매형",intent:"언어 부담을 줄이는 이동 서비스 선택",affiliate:"한국어 픽업·가이드",basis:"한국어 지원 범위·대기시간·취소 조건 확인"},
    {title:`${place} 가족여행 차량 예약, 인원과 캐리어에 맞는 차종 고르기`,keyword:`${place} 가족 차량 예약`,kind:"비교·구매형",intent:"가족 전용차량 예약",affiliate:"전용차량·픽업",basis:"탑승 인원·수하물 적재량·카시트 확인"},
    {title:`${place} 호텔 조식 포함 예약이 유리할까? 조식 조건 비교`,keyword:`${place} 호텔 조식`,kind:"비교·구매형",intent:"조식 포함 객실 예약 결정",affiliate:"호텔 예약",basis:"동일 객실·날짜의 조식 포함 및 불포함 요금 비교"},
    {title:`${place} 호텔 수영장·키즈클럽 운영 정보, 가족 숙소 선택 기준`,keyword:`${place} 호텔 수영장 키즈클럽`,kind:"비교·구매형",intent:"가족형 숙소 선택·예약",affiliate:"가족 호텔·리조트",basis:"운영 시간·연령 제한·유료 여부 확인"},
    {title:`${place} 아이 동반 호텔 예약, 아동 조식·침대·추가요금 확인`,keyword:`${place} 아동 동반 호텔 예약`,kind:"비교·구매형",intent:"아동 동반 객실 결제 전 확인",affiliate:"호텔 예약",basis:"아동 나이·침대·조식·추가 인원 정책 확인"},
    {title:`${place} 가족 객실과 커넥팅룸 비교, 몇 명까지 숙박할 수 있을까?`,keyword:`${place} 가족 객실`,kind:"비교·구매형",intent:"가족 객실 구성과 투숙 인원 결정",affiliate:"호텔·리조트",basis:"최대 투숙 인원·침대 구성·커넥팅룸 보장 여부 확인"},
    {title:`${place} 호텔 예약 사이트 비교, 가격·조식·취소 조건 확인`,keyword:`${place} 호텔 예약 사이트 비교`,kind:"비교·구매형",intent:"예약처 선택 및 결제",affiliate:"호텔 예약",basis:"동일 날짜·객실·결제 통화·취소 조건으로 비교"},
    {title:`${place} 숙소 무료 취소와 환불 규정, 예약 전 확인할 항목`,keyword:`${place} 숙소 무료 취소`,kind:"비교·구매형",intent:"취소 위험을 줄이고 예약 결정",affiliate:"호텔 예약",basis:"판매처별 취소 마감 시각과 환불 규정 확인"},
    {title:`${place} 항공권 예약 전 확인할 것, 수하물·좌석·변경 수수료`,keyword:`${place} 항공권 예약`,kind:"비교·구매형",intent:"항공권 결제 전 조건 확인",affiliate:"항공권 예약",basis:"항공사 운임 규정과 최종 결제액 확인"},
    {title:`${place} 여행 유심과 eSIM 비교, 데이터·통화·설치 방법`,keyword:`${place} 유심 eSIM`,kind:"비교·구매형",intent:"여행 통신 상품 선택·구매",affiliate:"유심·eSIM",basis:"지원 기종·데이터 제공량·개통 조건 확인"},
    {title:`${place} 환전과 현지 결제 방법, 카드·현금 사용 팁`,keyword:`${place} 환전 카드`,kind:"검색 유입형",intent:"여행 경비 결제 방법 탐색",affiliate:"여행 카드·환전",basis:"현지 통화·수수료·결제 가능 여부 확인"},
    {title:`${place} 여행자보험 비교, 가족여행 보장 항목과 가입 전 확인사항`,keyword:`${place} 여행자보험`,kind:"비교·구매형",intent:"여행자보험 가입 검토",affiliate:"여행자보험",basis:"보장 범위·면책·보험료·가입 조건 확인"},
    {title:`${place} 인기 투어와 입장권 예약, 현장 구매와 사전 예약 비교`,keyword:`${place} 투어 입장권 예약`,kind:"비교·구매형",intent:"관광 상품 사전 예약",affiliate:"투어·입장권",basis:"운영사 공식 일정·포함사항·취소 조건 확인"},
    {title:`${place} 여행 맛집과 쇼핑 명소, 위치별 동선 정리`,keyword:`${place} 맛집 쇼핑`,kind:"검색 유입형",intent:"현지 방문 장소 탐색",affiliate:"현지 투어·예약",basis:"영업 여부·위치·최신 이용 정보 확인"},
    {title:`${place} 여행 경로 짜기, 공항·호텔·관광지 이동 동선`,keyword:`${place} 여행 동선`,kind:"검색 유입형",intent:"여행 일정과 이동 동선 계획",affiliate:"교통·투어",basis:"실제 거리·교통편·소요시간 확인"},
    {title:`${place} 여행 패키지 포함사항 확인, 노쇼핑·노옵션 조건 비교`,keyword:`${place} 패키지 포함사항`,kind:"비교·구매형",intent:"패키지 최종 상품 선택",affiliate:"여행사 패키지",basis:"일정표·쇼핑·옵션·팁·유류할증료 확인"},
    {title:`${place} 여행 특가 예약 시 주의할 점, 추가 비용과 변경 조건`,keyword:`${place} 여행 특가 예약`,kind:"할인·특가형",intent:"특가 상품 최종 결제 판단",affiliate:"항공·호텔·패키지",basis:"표시 가격이 아닌 최종 결제액과 변경·환불 조건 확인"},
    {title:`${place} 여행 출발 전 체크리스트, 입국·결제·교통 준비`,keyword:`${place} 여행 체크리스트`,kind:"검색 유입형",intent:"출발 전 준비사항 점검",affiliate:"통신·교통·여행용품",basis:"정부·항공사·현지 기관의 최신 안내 확인"},
  ];
  topics.push(...additionalTopics);
  if (/베트남|나트랑|다낭|호치민|하노이|푸꾸옥/i.test(place)) {
    topics.push(
      {title:`${place} 그랩 사용법, 차량 호출·목적지 입력·결제 방법`,keyword:`${place} 그랩 사용법`,kind:"검색 유입형",intent:"현지 차량 호출 앱 이용",affiliate:"교통 앱·통신",basis:"앱의 현재 기능·결제 가능 수단 확인"},
      {title:`${place} 그랩과 한국어 가능 픽업 비교, 어떤 이동이 편할까?`,keyword:`${place} 그랩 한국어 픽업 비교`,kind:"비교·구매형",intent:"현지 호출 앱과 사전 예약 차량 선택",affiliate:"공항 픽업·전용차량",basis:"동일 구간·인원·짐 기준 가격과 서비스 비교"},
      {title:`${place} 그랩이 부담스럽다면? 한국어 가능 차량 사전 예약 방법`,keyword:`${place} 한국어 픽업 예약`,kind:"비교·구매형",intent:"언어 소통 부담을 줄이는 차량 예약",affiliate:"한국어 픽업·전용차량",basis:"한국어 응대 범위·기사 연락 방식·취소 조건 확인"},
    );
  }
  if (group) {
    topics.push({title:`${place} ${group} 여행 숙소와 이동수단 예약 체크리스트`,keyword:`${place} ${group} 숙소 차량 예약`,kind:"비교·구매형",intent:"동행과 여행 조건에 맞는 숙소·차량 예약",affiliate:"호텔·전용차량",basis:"객실 정원·차량 좌석·짐 적재량 확인"});
  }
  if(visited){
    const mode=travelMode==="자유여행"?"자유여행":travelMode==="에어텔"?"에어텔":"패키지여행";
    topics.push(
      {title:`${place} ${mode} 실제 이용 후기, 예약부터 여행까지 정리`,keyword:`${place} ${mode} 후기`,kind:"경험·정보형",intent:"실제 이용 경험 확인",affiliate:"항공·호텔·여행 상품",basis:"사용자가 제공한 실제 경험만 반영"},
      {title:`${place} ${mode} 이용 팁과 아쉬웠던 점, 예약 전 참고할 내용`,keyword:`${place} ${mode} 팁`,kind:"경험·정보형",intent:"실제 이용자의 팁·단점 확인",affiliate:"관련 예약 상품",basis:"직접 경험과 확인 가능한 정보 구분"}
    );
  } else {
    topics.push(
      {title:`${place} 여행 전 알아둘 것, 처음 가는 사람을 위한 예약 가이드`,keyword:`${place} 여행 예약`,kind:"검색 유입형",intent:"방문 전 정보 탐색",affiliate:"항공·호텔·투어",basis:"공식 자료와 현재 판매 상품 조사"},
      {title:`${place} 여행 상품 고르는 법, 예약 전에 비교할 항목 정리`,keyword:`${place} 여행 상품 비교`,kind:"비교·구매형",intent:"예약 후보 선택",affiliate:"패키지·호텔·항공",basis:"상품별 조건을 확인해 비교"}
    );
  }
  if(companions.includes("가족")) topics.push(
    {title:`${place} 아이와 가족여행 숙소 추천, 키즈시설·수영장·조식 비교`,keyword:`${place} 아이와 가족여행 숙소`,kind:"비교·구매형",intent:"아이 동반 숙소 예약",affiliate:"가족 리조트·호텔",basis:"아동 연령·시설 운영 여부 확인"},
    {title:`${place} 아이 동반 여행, 항공·숙소 예약 전 확인할 조건`,keyword:`${place} 아이 동반 여행`,kind:"검색 유입형",intent:"가족 여행 불편·추가 비용 예방",affiliate:"항공·호텔·투어",basis:"연령별 규정과 공식 안내 확인"}
  );
  if(companions.includes("부모님 동반")) topics.push(
    {title:`${place} 부모님 동반 가족여행 숙소, 객실 구성과 식사 조건 비교`,keyword:`${place} 부모님 동반 가족 숙소`,kind:"비교·구매형",intent:"부모님 동반 숙소 예약",affiliate:"호텔·리조트",basis:"객실 정원·침대·추가요금 확인"},
    {title:`${place} 부모님과 함께하는 여행, 패키지와 자유여행 중 무엇이 편할까?`,keyword:`${place} 부모님 동반 여행`,kind:"비교·구매형",intent:"다세대 여행 방식 결정",affiliate:"패키지·호텔·교통",basis:"이동 강도·식사·휴식·일정 비교"}
  );
  if(companions.includes("대가족")) topics.push(
    {title:`${place} 대가족 숙소 추천, 여러 객실과 독채 비교`,keyword:`${place} 대가족 숙소`,kind:"비교·구매형",intent:"대규모 가족 숙소 예약",affiliate:"호텔·리조트·독채",basis:"최대 투숙 인원·객실 배치·추가요금 확인"},
    {title:`${place} 대가족 여행 준비, 항공권·숙소·차량 예약 팁`,keyword:`${place} 대가족 여행`,kind:"검색 유입형",intent:"대가족 여행 예약 계획",affiliate:"항공·숙소·차량·패키지",basis:"단체 예약 조건과 인원별 요금 확인"}
  );
  if(companions.includes("성인 3인 이상")) topics.push(
    {title:`${place} 성인 3인 이상 여행 숙소, 객실 정원과 침대 구성 비교`,keyword:`${place} 성인 3인 이상 숙소`,kind:"비교·구매형",intent:"성인 일행 숙소 예약",affiliate:"호텔 예약",basis:"객실 정원·침대 구성 확인"},
    {title:`${place} 성인 3인 이상 여행, 자유일정과 패키지 비교`,keyword:`${place} 성인 3인 이상 여행`,kind:"비교·구매형",intent:"성인 일행의 여행 방식 결정",affiliate:"패키지·투어·호텔",basis:"인원별 가격과 일정 유연성 비교"}
  );
  if(/골프/i.test(notes)) topics.push(
    {title:`${place} 골프여행 준비, 골프장 선택과 예약 전 확인사항`,keyword:`${place} 골프여행`,kind:"비교·구매형",intent:"골프장·라운딩 예약",affiliate:"골프장·골프 투어",basis:"골프장 공식 요금·예약 조건 확인"},
    {title:`${place} 골프장 비교, 코스·위치·그린피 기준으로 선택하기`,keyword:`${place} 골프장 비교`,kind:"비교·구매형",intent:"골프장 선택·예약",affiliate:"골프 예약·투어",basis:"공식 코스 정보와 요금 확인"}
  );
  if(/스파|마사지|네일|쇼핑|맛집|식당|투어|액티비티/i.test(notes)) topics.push(
    {title:`${place} 현지 체험과 즐길 거리, 예약 전 가격·이용 조건 비교`,keyword:`${place} 현지 체험 예약`,kind:"비교·구매형",intent:"현지 체험 상품 예약",affiliate:"투어·액티비티",basis:"운영사 공식 정보와 예약 조건 확인"}
  );
  return topics.map((topic,index)=>({...topic,id:`${Date.now()}-${index}`,status:"아이디어" as TopicStatus}));
}
function makeDiscountTopics(destination: string): TravelTopic[] {
  const place = destination.trim();
  const rows: Array<[string, string, string, string]> = [
    ["${place} 여행 할인 정보, 지금 확인할 쿠폰과 프로모션", "여행 할인", "호텔·항공·투어", "공식 프로모션과 적용 기간 확인"],
    ["${place} 호텔 할인코드와 카드 혜택, 예약 전 적용 조건 정리", "호텔 할인코드", "호텔 예약", "쿠폰 중복·결제수단·숙박일 조건 확인"],
    ["${place} 패키지여행 얼리버드·특가, 가격과 포함사항 비교", "패키지 특가", "여행사 패키지", "출발일·최종 결제액·추가 비용 확인"],
    ["${place} 리조트 프로모션, 조식·아동 혜택·연박 할인 확인", "리조트 프로모션", "호텔 예약", "대상 객실·아동 나이·투숙 기간 확인"],
    ["${place} 항공권 특가와 수하물 조건, 최종 결제액 비교", "항공권 특가", "항공권 예약", "유류할증료·수하물·환불 조건 확인"],
  ];
  return rows.map(([title, keyword, affiliate, basis], index) => ({
    id: `deal-${Date.now()}-${index}`, title: title.split("${place}").join(place), keyword: `${place} ${keyword}`,
    kind: "할인·특가형" as TopicKind, intent: "할인 적용 후 예약 여부 결정", affiliate, basis, status: "아이디어" as TopicStatus,
  }));
}

export default function TravelSeriesStudio({ onSelectTopic }: Props) {
  const [destination, setDestination] = useState("");
  const [season, setSeason] = useState("");
  const [companions, setCompanions] = useState<string[]>([]);
  const [travelMode, setTravelMode] = useState<TravelMode>("아직 미정");
  const [notes, setNotes] = useState("");
  const [series, setSeries] = useState<TravelSeries[]>([]);
  const [activeId, setActiveId] = useState("");
  const [tab, setTab] = useState<"series" | "discount" | "performance">("series");
  const [loaded, setLoaded] = useState(false);
  const [manualTitle, setManualTitle] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as TravelSeries[];
        setSeries(saved);
        setActiveId(saved[0]?.id || "");
      }
    } catch { /* Keep the planner usable if saved data is invalid. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(series));
  }, [series, loaded]);

  const activeSeries = useMemo(() => series.find((item) => item.id === activeId) || null, [series, activeId]);
  const updateActive = (updater: (current: TravelSeries) => TravelSeries) => {
    if (!activeId) return;
    setSeries((old) => old.map((item) => item.id === activeId ? updater(item) : item));
  };

  const generateSeries = () => {
    if (!destination.trim()) return;
    const id = `series-${Date.now()}`;
    const next: TravelSeries = {
      id, destination: destination.trim(), season: season.trim(), companions,
      travelMode, notes: notes.trim(),
      topics: makeTopics(destination, companions, notes, travelMode),
      createdAt: new Date().toISOString(),
    };
    setSeries((old) => [next, ...old]);
    setActiveId(id);
    setTab("series");
  };

  const generateDiscountIdeas = () => {
    if (!activeSeries) return;
    const deals = makeDiscountTopics(activeSeries.destination);
    updateActive((current) => ({ ...current, topics: [...current.topics, ...deals.filter((deal) => !current.topics.some((item) => item.title === deal.title))] }));
    setTab("discount");
  };

  const addManualTopic = () => {
    if (!activeSeries || !manualTitle.trim()) return;
    const title = manualTitle.trim();
    updateActive((current) => ({ ...current, topics: [...current.topics, {
      id: `manual-${Date.now()}`, title, keyword: title, kind: "검색 유입형", intent: "사용자 직접 추가", affiliate: "연결 상품 직접 지정", basis: "사용자 직접 입력", status: "아이디어",
    }] }));
    setManualTitle("");
  };

  const moveTopic = (index: number, direction: -1 | 1) => updateActive((current) => {
    const next = [...current.topics];
    const target = index + direction;
    if (target < 0 || target >= next.length) return current;
    [next[index], next[target]] = [next[target], next[index]];
    return { ...current, topics: next };
  });

  const selectForWriting = (topic: TravelTopic) => {
    updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: "작성 시작" } : item) }));
    const isPreVisit = activeSeries?.travelMode === "아직 미정";
    const purpose = topic.kind === "비교·구매형" ? "비교·분석"
      : isPreVisit ? topic.kind === "할인·특가형" ? "비교·분석" : "정보 제공"
      : topic.kind === "경험·정보형" ? "경험 리뷰"
      : topic.kind === "할인·특가형" ? "추천·판매" : "정보 제공";
    const researchBrief = [
      "[여행 콘텐츠 조사 기준]",
      `여행지: ${activeSeries?.destination || ""}`,
      `여행 시기: ${activeSeries?.season || "미정"}`,
      `동행과 계획 인원: ${describeCompanions(activeSeries?.companions ?? []) || "미선택"}`,
      "동행별 인원은 계획을 위한 기준입니다. 여러 유형이 선택되면 각각 별도 조건으로 다루고 인원을 합산하지 마세요.",
      `실제 이용 방식: ${activeSeries?.travelMode || "미정"}`,
      `추가 소재: ${activeSeries?.notes || "없음"}`,
      `콘텐츠 목적: ${isPreVisit ? `방문 전 ${purpose}` : topic.kind} / ${topic.intent}`,
      `제휴 연결 후보: ${topic.affiliate}`,
      `자료 확인 기준: ${topic.basis}`,
      isPreVisit ? "미방문으로 처리하고 글감에 맞는 방문 전 정보형 또는 비교형으로 작성하세요. 직접 방문·예약·이용한 경험을 만들지 말고, 공식 자료와 확인 가능한 상품 정보로 예약 전 확인 사항을 정리하세요." : `실제 이용한 방식은 ${activeSeries?.travelMode}입니다. 해당 방식의 경험은 사용자가 제공한 사실만 후기처럼 쓰고, 제공되지 않은 경험은 만들지 마세요.`,
      "가격·할인·재고·예약 가능 여부는 확인 날짜와 판매처를 표시하세요. 최저가를 입증하지 못하면 최저가라고 표현하지 마세요.",
      "검색량이 확인되지 않았다면 수치를 만들지 마세요. 네이버 블로그 검색 문서 수는 월간 검색량이 아니므로 검색량으로 표기하지 마세요.",
    ].join("\n");
    onSelectTopic({ title: topic.title, keyword: topic.keyword, purpose, researchBrief });
  };

  const visibleTopics = activeSeries?.topics.filter((topic) => topic.status !== "제외") || [];
  const selectedCount = visibleTopics.filter((topic) => topic.status === "작성 예정").length;
  const performanceTopics = activeSeries?.topics.filter((topic) => topic.status !== "제외") || [];
  const performanceTotals = performanceTopics.reduce((total, topic) => {
    const metrics = topic.performance || { views: 0, clicks: 0, bookings: 0, revenue: 0 };
    return { views: total.views + metrics.views, clicks: total.clicks + metrics.clicks, bookings: total.bookings + metrics.bookings, revenue: total.revenue + metrics.revenue };
  }, { views: 0, clicks: 0, bookings: 0, revenue: 0 });
  const percent = (value: number, base: number) => base > 0 ? `${(value / base * 100).toFixed(1)}%` : "—";
  const won = (value: number) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 }).format(value) + "원";
  const updatePerformance = (topicId: string, field: "views" | "clicks" | "bookings" | "revenue" | "postUrl", value: string) => {
    updateActive((current) => ({ ...current, topics: current.topics.map((topic) => {
      if (topic.id !== topicId) return topic;
      const previous = topic.performance || { views: 0, clicks: 0, bookings: 0, revenue: 0 };
      return { ...topic, performance: { ...previous, [field]: field === "postUrl" ? value : Math.max(0, Number(value) || 0), updatedAt: new Date().toISOString() } };
    }) }));
  };

  return <section className="mx-auto max-w-6xl space-y-5 pb-8">
    <div className="rounded-3xl bg-[#665174] p-6 text-white md:p-8">
      <p className="text-[10px] tracking-[.2em] text-[#DCCFE5]">PICKMOM LAB · TRAVEL CONTENT PLANNER</p>
      <h2 className="mt-3 text-2xl font-semibold md:text-3xl">여행 시리즈 기획</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#E8DFEC]">여행 정보를 입력하면 블로그에 올릴 수 있는 제목으로 연재 주제를 구성해요. 직접 다녀오지 않은 여행지도 사전 조사형 콘텐츠로 기획할 수 있어요.</p>
    </div>

    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-4 rounded-2xl border border-[#ECE8EA] bg-white p-5 md:p-6">
        <div><h3 className="font-semibold">여행 정보 입력</h3><p className="mt-1 text-xs text-[#918995]">동행 유형에 맞춰 기본 인원을 적용해요. ‘아직 미정’이면 방문 전 정보형·비교형 글을 만들어요.</p></div>
        <label className="block text-xs text-[#817787]">여행지 *<input value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="예: 나트랑, 오사카, 호주 시드니" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <label className="block text-xs text-[#817787]">여행 시기<input value={season} onChange={(event) => setSeason(event.target.value)} placeholder="예: 2027년 1월, 겨울방학, 미정" className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm text-[#29252D]"/></label>
        <div><p className="text-xs text-[#817787]">동행 유형</p><div className="mt-2 flex flex-wrap gap-2">{companionOptions.map((item) => <button type="button" key={item} onClick={() => setCompanions((old) => old.includes(item) ? old.filter((value) => value !== item) : [...old, item])} className={`rounded-full border px-3 py-2 text-xs ${companions.includes(item) ? "border-[#8D789C] bg-[#F3EDF7] font-semibold text-[#665174]" : "border-[#EAE6E8] text-[#817787]"}`}>{item}</button>)}</div>{companions.length > 0 && <p className="mt-2 text-xs text-[#817787]">계획 인원 · {describeCompanions(companions)}</p>}</div>
        <label className="block text-xs text-[#817787]">실제 이용한 여행 방식<select value={travelMode} onChange={(event) => setTravelMode(event.target.value as TravelMode)} className="mt-2 w-full rounded-xl border border-[#E6E0E8] bg-white p-3 text-sm text-[#29252D]">{modeOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="block text-xs text-[#817787]">직접 경험 및 추가 소재<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} placeholder="예: 골프 라운딩 경험, 이용한 리조트, 아이와 가고 싶은 곳, 부모님 여행 상품 조사 등. 쓰고 싶지 않은 소재는 입력하지 않아도 됩니다." className="mt-2 w-full rounded-xl border border-[#E6E0E8] p-3 text-sm leading-6 text-[#29252D]"/></label>
        <button type="button" onClick={generateSeries} disabled={!destination.trim()} className="w-full rounded-xl bg-[#665174] px-5 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#C9C1CE]">여행 시리즈 제목 만들기 →</button>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#ECE8EA] bg-white p-2">
          <button onClick={() => setTab("series")} className={`rounded-xl px-4 py-3 text-xs font-semibold ${tab === "series" ? "bg-[#665174] text-white" : "text-[#817787]"}`}>여행 시리즈</button>
          <button onClick={() => setTab("discount")} className={`rounded-xl px-4 py-3 text-xs font-semibold ${tab === "discount" ? "bg-[#665174] text-white" : "text-[#817787]"}`}>할인·특가 주제</button>
          <button onClick={() => setTab("performance")} className={`rounded-xl px-4 py-3 text-xs font-semibold ${tab === "performance" ? "bg-[#665174] text-white" : "text-[#817787]"}`}>성과 분석</button>
        </div>
        {series.length > 0 && <label className="block text-xs text-[#817787]">저장된 시리즈<select value={activeId} onChange={(event) => setActiveId(event.target.value)} className="mt-2 w-full rounded-xl border border-[#E6E0E8] bg-white p-3 text-sm text-[#29252D]">{series.map((item) => <option key={item.id} value={item.id}>{item.destination}{item.season ? ` · ${item.season}` : ""}</option>)}</select></label>}
        {!activeSeries ? <div className="rounded-2xl border border-dashed border-[#DED6E3] bg-white p-10 text-center"><p className="text-sm font-semibold text-[#665174]">아직 만든 여행 시리즈가 없어요.</p><p className="mt-2 text-xs text-[#918995]">왼쪽에 여행지를 입력하고 제목을 만들어 보세요.</p></div> : <>
          <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{activeSeries.destination} 콘텐츠 제목</h3><p className="mt-1 text-xs text-[#918995]">{activeSeries.season || "시기 미정"} · {describeCompanions(activeSeries.companions) || "동행 미선택"} · 이용 방식: {activeSeries.travelMode}</p></div><span className="rounded-full bg-[#F5F1F6] px-3 py-1 text-[10px] text-[#715B80]">{visibleTopics.length}개 주제</span></div>
            <div className="mt-3 flex flex-wrap gap-2"><button onClick={generateDiscountIdeas} className="rounded-lg border border-[#D8C9E5] bg-[#F8F5FA] px-3 py-2 text-xs font-semibold text-[#665174]">할인·특가 제목 추가</button><button onClick={() => updateActive((current) => ({ ...current, topics: [...current.topics, ...makeTopics(current.destination, current.companions, current.notes, current.travelMode).filter((topic) => !current.topics.some((existing) => existing.title === topic.title))] }))} className="rounded-lg border px-3 py-2 text-xs text-[#665174]">주제 더 추천받기</button></div>
          </div>
          {tab === "discount" && <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4"><h3 className="font-semibold">할인·특가 콘텐츠 발굴</h3><p className="mt-2 text-xs leading-5 text-[#918995]">현재 판매 중인 할인이나 최저가를 자동 확인하는 기능은 아직 연결되지 않았어요. 아래는 프로모션을 조사하기 위한 제목 후보이며, 실제 혜택·기간·적용 조건을 확인한 뒤 발행해야 합니다.</p><button onClick={generateDiscountIdeas} className="mt-3 rounded-lg bg-[#665174] px-4 py-2.5 text-xs font-semibold text-white">할인·특가 제목 생성</button></div>}
          {tab === "performance" && <div className="space-y-4">
            <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4">
              <h3 className="font-semibold">여행 콘텐츠 성과 요약</h3>
              <p className="mt-1 text-xs leading-5 text-[#918995]">네이버 블로그와 제휴 플랫폼에서 확인한 숫자를 글별로 입력하세요. 입력한 값은 이 브라우저에 저장되고 지표는 자동 계산됩니다.</p>
              <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                <div className="rounded-xl bg-[#F8F5FA] p-3"><p className="text-[10px] text-[#817787]">총 조회수</p><p className="mt-1 text-lg font-semibold text-[#493A54]">{performanceTotals.views.toLocaleString("ko-KR")}</p></div>
                <div className="rounded-xl bg-[#F8F5FA] p-3"><p className="text-[10px] text-[#817787]">제휴 클릭</p><p className="mt-1 text-lg font-semibold text-[#493A54]">{performanceTotals.clicks.toLocaleString("ko-KR")}</p><p className="text-[10px] text-[#817787]">클릭률 {percent(performanceTotals.clicks, performanceTotals.views)}</p></div>
                <div className="rounded-xl bg-[#F8F5FA] p-3"><p className="text-[10px] text-[#817787]">예약 건수</p><p className="mt-1 text-lg font-semibold text-[#493A54]">{performanceTotals.bookings.toLocaleString("ko-KR")}</p><p className="text-[10px] text-[#817787]">클릭 대비 {percent(performanceTotals.bookings, performanceTotals.clicks)}</p></div>
                <div className="rounded-xl bg-[#F8F5FA] p-3"><p className="text-[10px] text-[#817787]">확정 수익</p><p className="mt-1 text-lg font-semibold text-[#493A54]">{won(performanceTotals.revenue)}</p><p className="text-[10px] text-[#817787]">클릭당 {performanceTotals.clicks ? won(performanceTotals.revenue / performanceTotals.clicks) : "—"}</p></div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4">
              <h3 className="font-semibold">글별 실적 입력</h3>
              <p className="mt-1 text-xs leading-5 text-[#918995]">발행한 글의 조회수, 제휴 링크 클릭, 예약 건수, 확정 수익을 입력하세요. 예약 건수와 수익은 취소·환불이 반영된 확정값으로 기록하는 것을 권장합니다.</p>
              <div className="mt-3 space-y-3">{performanceTopics.map((topic) => {
                const metrics = topic.performance || { views: 0, clicks: 0, bookings: 0, revenue: 0, postUrl: "" };
                return <article key={topic.id} className="rounded-xl border border-[#F0ECF1] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold leading-5">{topic.title}</p><span className="rounded-full bg-[#F5F1F6] px-2 py-1 text-[10px] text-[#715B80]">{topic.status}</span></div>
                  <label className="mt-3 block text-[10px] text-[#817787]">발행한 블로그 글 URL<input value={metrics.postUrl || ""} onChange={(event) => updatePerformance(topic.id, "postUrl", event.target.value)} placeholder="https://blog.naver.com/..." className="mt-1 w-full rounded-lg border border-[#E6E0E8] p-2.5 text-xs text-[#29252D]"/></label>
                  <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
                    <label className="text-[10px] text-[#817787]">조회수<input type="number" min="0" step="1" value={metrics.views} onChange={(event) => updatePerformance(topic.id, "views", event.target.value)} className="mt-1 w-full rounded-lg border border-[#E6E0E8] p-2.5 text-sm text-[#29252D]"/></label>
                    <label className="text-[10px] text-[#817787]">제휴 링크 클릭<input type="number" min="0" step="1" value={metrics.clicks} onChange={(event) => updatePerformance(topic.id, "clicks", event.target.value)} className="mt-1 w-full rounded-lg border border-[#E6E0E8] p-2.5 text-sm text-[#29252D]"/></label>
                    <label className="text-[10px] text-[#817787]">예약 건수<input type="number" min="0" step="1" value={metrics.bookings} onChange={(event) => updatePerformance(topic.id, "bookings", event.target.value)} className="mt-1 w-full rounded-lg border border-[#E6E0E8] p-2.5 text-sm text-[#29252D]"/></label>
                    <label className="text-[10px] text-[#817787]">확정 수익(원)<input type="number" min="0" step="1" value={metrics.revenue} onChange={(event) => updatePerformance(topic.id, "revenue", event.target.value)} className="mt-1 w-full rounded-lg border border-[#E6E0E8] p-2.5 text-sm text-[#29252D]"/></label>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#817787]"><span>클릭률 {percent(metrics.clicks, metrics.views)}</span><span>예약 전환율 {percent(metrics.bookings, metrics.clicks)}</span><span>클릭당 수익 {metrics.clicks ? won(metrics.revenue / metrics.clicks) : "—"}</span></div>
                </article>;
              })}</div>
            </div>
            <p className="text-[10px] leading-5 text-[#A49AA9]">성과 데이터는 현재 브라우저의 로컬 저장소에만 보관됩니다. 제휴 플랫폼·네이버 블로그에서 자동 수집한 값이 아니며, 직접 확인한 실적을 입력해야 합니다. 여러 기기 간 동기화나 자동 예약 추적은 아직 지원하지 않습니다.</p>
          </div>}
          {tab !== "performance" && <div className="rounded-2xl border border-[#ECE8EA] bg-white p-4">
            <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">연재할 제목 선택</h3><span className="text-xs text-[#918995]">선택 {selectedCount}개</span></div>
            <div className="space-y-3">{visibleTopics.filter((topic) => tab === "discount" ? topic.kind === "할인·특가형" : true).map((topic) => { const topicIndex = activeSeries.topics.findIndex((item) => item.id === topic.id); return <article key={topic.id} className="rounded-xl border border-[#F0ECF1] p-3">
              <div className="flex items-start gap-2"><input type="checkbox" aria-label={topic.title + " 작성 예정 선택"} checked={topic.status === "작성 예정"} onChange={(event) => updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: event.target.checked ? "작성 예정" : "아이디어" } : item) }))} className="mt-1 h-4 w-4 accent-[#665174]"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#F5F1F6] px-2 py-1 text-[10px] text-[#715B80]">{topic.kind}</span><span className="text-[10px] text-[#A49AA9]">{topic.status}</span><select aria-label={topic.title + " 진행 상태"} value={topic.status} onChange={(event) => updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: event.target.value as TopicStatus } : item) }))} className="ml-auto max-w-28 rounded-md border border-[#EAE6E8] bg-white px-2 py-1 text-[10px]"><option value="아이디어">아이디어</option><option value="작성 예정">작성 예정</option><option value="작성 시작">작성 시작</option><option value="발행 완료">발행 완료</option></select></div><h4 className="mt-2 text-sm font-semibold leading-6">{topic.title}</h4><p className="mt-1 text-[11px] text-[#918995]">키워드: {topic.keyword}</p><p className="mt-1 text-[11px] leading-5 text-[#817787]">검색 의도: {topic.intent} · 연결 후보: {topic.affiliate}</p><p className="mt-1 text-[10px] text-[#817787]">예약 연결 가능성(주제 유형 기준): {topic.kind === "비교·구매형" || topic.kind === "할인·특가형" ? "높음" : topic.kind === "경험·정보형" ? "보통" : "낮음"} · 실제 클릭률·예약 전환율 데이터는 아닙니다.</p><p className="mt-1 text-[10px] text-[#A49AA9]">자료 확인: {topic.basis} · 검색량/경쟁도: 미측정</p></div></div>
              <div className="mt-3 flex flex-wrap items-center gap-2"><button onClick={() => selectForWriting(topic)} className="rounded-lg bg-[#665174] px-3 py-2 text-xs font-semibold text-white">이 제목으로 글쓰기 →</button><button onClick={() => moveTopic(topicIndex, -1)} disabled={topicIndex === 0} className="rounded-lg border px-2.5 py-2 text-xs disabled:opacity-30">위로</button><button onClick={() => moveTopic(topicIndex, 1)} disabled={topicIndex === activeSeries.topics.length - 1} className="rounded-lg border px-2.5 py-2 text-xs disabled:opacity-30">아래로</button><button onClick={() => updateActive((current) => ({ ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: "제외" } : item) }))} className="rounded-lg border px-2.5 py-2 text-xs text-[#A16D79]">제외</button></div>
            </article>; })}</div>
            <div className="mt-4 border-t border-[#F0ECF1] pt-4"><label className="block text-xs text-[#817787]">직접 추가할 제목<input value={manualTitle} onChange={(event) => setManualTitle(event.target.value)} placeholder="예: 나트랑 골프장 3곳 비교" className="mt-2 w-full rounded-lg border p-3 text-sm"/></label><button onClick={addManualTopic} disabled={!manualTitle.trim()} className="mt-2 rounded-lg border px-3 py-2 text-xs font-semibold text-[#665174] disabled:opacity-40">제목 추가</button></div>
          </div>}
          <p className="text-[10px] leading-5 text-[#A49AA9]">저장된 시리즈는 현재 브라우저에 보관됩니다. 생성된 제목은 검색량 검증이나 실시간 가격 비교 결과가 아닙니다. 실제 경험이 없는 경우 사전 조사형으로 작성하고, 할인·최저가 표현은 판매처의 현재 조건을 확인한 뒤 사용하세요.</p>
        </>}
      </div>
    </div>
  </section>;
}
