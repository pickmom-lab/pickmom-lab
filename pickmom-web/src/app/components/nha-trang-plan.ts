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
  [2, "나트랑 항공권 수하물과 변경 조건", "information"],
  [3, "알마 리조트 객실별 샤워 공간 확인", "information"],
  [3, "알마 리조트 취소·변경 조건 체크", "reservation"],
  [3, "대가족 객실 여러 개 예약 전 요청 사항", "reservation"],
  [3, "나트랑 가족 숙소 조식 포함 조건 비교", "comparison"],
  [3, "알마 리조트 오션뷰 예약 전 확인 사항", "reservation"],
  [3, "나트랑 가족 리조트 시설 비교 기준", "comparison"],
  [4, "나트랑 골프장 위치와 이동 시간 비교", "comparison"],
  [4, "아이 동반 나트랑 현지 투어 선택 기준", "comparison"],
  [5, "나트랑 통신과 결제 준비", "information"],
  [5, "골프백과 아이 짐 체크리스트", "information"],
  [6, "나트랑 리조트와 시내를 오가는 방법", "information"],
] as const;
