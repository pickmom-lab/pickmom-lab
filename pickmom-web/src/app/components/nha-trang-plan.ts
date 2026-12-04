export const nhaTrangExperience = [
  "알마 리조트에서 성인 2명과 아이 2명이 오션뷰 객실을 직접 이용했어요.",
  "킹베드, 당시 무료로 이용한 소파베드, 별도 샤워 공간이 있었어요.",
  "아이는 보호자와 함께 키즈클럽을 이용했어요.",
  "실제 객실명, 결제액, 현재 소파베드 제공 조건은 미확인이에요.",
  "나트랑에서 직접 라운딩했어요. 골프장명과 결제액은 미확인이에요.",
  "풀빌라와 복수 스위트는 비교 조사 대상으로, 실제 이용 여부와 조건을 확인한 자료만 쓰세요.",
].join("\n");

export const travelStages = [
  "여행지 결정", "일정과 예산", "항공권", "숙소 예약",
  "현지 액티비티", "출발 전 준비", "현지 여행",
] as const;

// Array order is the initial editorial queue, with the first 15 prioritized.
export const nhaTrangTopics = [
  [3, "알마 리조트 4인 가족 오션뷰 객실 실제 후기", "reservation"],
  [3, "알마 리조트 대가족 풀빌라와 복수 스위트 비교", "comparison"],
  [3, "알마 리조트 키즈클럽 보호자 동반 후기", "information"],
  [3, "알마 리조트 킹베드와 소파베드 가족 잠자리", "information"],
  [4, "나트랑 골프 실제 라운딩 후기", "reservation"],
  [1, "나트랑 4인 가족 일정과 예산 짜는 법", "information"],
  [3, "알마 리조트 4인 예약 전 객실 정원 확인", "reservation"],
  [4, "나트랑 골프 그린피·캐디피·카트비 확인법", "reservation"],
  [4, "가족 휴양과 골프를 함께 넣는 일정", "information"],
  [3, "나트랑 가족 숙소 위치와 공항 이동 비교", "comparison"],
  [0, "나트랑 가족여행이 맞는 가족은?", "information"],
  [1, "나트랑 숙박과 골프 예산 나누기", "information"],
  [2, "아이와 나트랑 항공편 시간대 비교", "comparison"],
  [5, "아이와 나트랑 출발 전 준비물", "information"],
  [6, "깜란 공항에서 가족 숙소까지 이동", "comparison"],
  [0, "나트랑과 푸꾸옥 가족여행 비교", "comparison"],
  [0, "나트랑 가족여행 시기 고르는 법", "information"],
  [1, "나트랑 리조트 중심 일정과 시내 일정 비교", "comparison"],
  [2, "나트랑 가족 항공권 예약 전 아동 수하물과 변경 조건", "reservation"],
  [3, "알마 리조트 객실별 샤워 공간 확인", "information"],
  [3, "알마 리조트 취소·변경 조건 체크", "reservation"],
  [3, "대가족 객실 여러 개 예약 전 요청 사항", "reservation"],
  [3, "알마 리조트 데이패스 예약 전 워터파크·점심 포함 조건", "reservation"],
  [3, "알마 리조트 오션뷰 예약 전 확인 사항", "reservation"],
  [3, "나트랑 가족 리조트 시설 비교 기준", "comparison"],
  [4, "나트랑 골프장 위치와 이동 시간 비교", "comparison"],
  [4, "알마 리조트 키즈 클래스 예약 전 연령과 프로그램별 신청 조건", "reservation"],
  [5, "나트랑 통신과 결제 준비", "information"],
  [5, "골프백과 아이 짐 체크리스트", "information"],
  [6, "알마 리조트 조식 포함 패키지 예약 전 깜란 공항 왕복 픽업 조건", "reservation"],
] as const;

export const nhaTrangEditorialUpdates: Record<string, {
  prior: string; keyword: string; note: string; evidence?: { title: string; url: string }[];
}> = {
  "studio-19": {
    prior: "나트랑 항공권 수하물과 변경 조건", keyword: "나트랑 가족 항공권 아동 수하물 변경 조건",
    note: "예약할 항공편의 아동 무료 수하물, 유모차 규정과 취소·변경 조건을 항공사와 운임별로 확인하세요.",
  },
  "studio-23": {
    prior: "나트랑 가족 숙소 조식 포함 조건 비교", keyword: "알마 리조트 데이패스 워터파크 점심 예약",
    note: "숙박 없이 이용하는 데이패스의 방문일 조건과 점심 또는 식음 크레딧, 아동 포함 조건을 예약 전에 확인하세요.",
    evidence: [{ title: "알마 리조트 공식 데이패스 안내", url: "https://www.alma-resort.com/alma-day-pass/" }],
  },
  "studio-27": {
    prior: "아이 동반 나트랑 현지 투어 선택 기준", keyword: "알마 리조트 키즈 클래스 연령 쿠키 피자 예약",
    note: "일반 키즈클럽 이용과 별도로 신청하는 쿠키·피자 등 클래스의 대상 연령, 요일, 신청 마감을 확인하세요.",
    evidence: [{ title: "알마 리조트 공식 키즈클럽·클래스 안내", url: "https://experiences.alma-resort.com/recreation/kids-club/" }],
  },
  "studio-30": {
    prior: "나트랑 리조트와 시내를 오가는 방법", keyword: "알마 리조트 조식 공항 왕복 픽업 패키지",
    note: "조식 포함 객실이라는 이유로 모든 요금제에 차량이 포함된다고 가정하지 말고, 선택한 패키지의 왕복 픽업, 인원과 예약 방법을 확인하세요.",
    evidence: [{ title: "알마 리조트 공식 패키지 안내", url: "https://www.alma-resort.com/alma-signature-packages/" }],
  },
};
