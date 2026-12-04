import type { WritingTemplate } from "./travel-template";

export const travelPromptVersion = "pickmom-trip-1";

const productRules = {
  숙소: "객실 정원, 아동 기준, 침대와 소파베드, 욕실 구조, 사진 출처를 확인하세요.",
  풀빌라: "한 객실과 복수 객실을 비교할 때 실제 수용 인원, 침실·욕실 수, 함께 쓰는 공간과 동일 조건의 총액을 확인하세요.",
  골프: "골프장명, 티타임, 그린피·캐디피·카트비와 이동을 확인하고 직접 라운딩한 내용만 후기로 쓰세요.",
  투어: "집결지, 소요 시간, 아동 제한, 포함·불포함 항목과 취소 조건을 확인하세요.",
};

export const travelStrategies = {
  information: "첫 문단에서 검색 질문에 바로 답하고, 필요한 일정·방법·제약을 구체적으로 설명하세요.",
  comparison: "동일 날짜와 인원(아동 나이 포함), 세금, 포함사항, 취소 조건일 때만 총액을 비교하고 선택 기준과 장단점을 설명하세요. 조건이 다르면 차이를 밝히고 가격 우열을 결론 내리지 마세요.",
  reservation: "선택한 예약 구조에 맞춰 독자의 예약 결정을 돕고 구매 전환 효과를 보장하지 마세요.",
};

export const reservationStructures = {
  price: "가격 우선",
  conditions: "조건 해결",
  alternatives: "대안 비교",
};

export type TravelContext = {
  contentId: string;
  destinationId?: string;
  templateVersion?: string;
  asset?: keyof typeof productRules;
  group: keyof typeof travelStrategies;
  brief: string;
  template?: WritingTemplate;
  experience?: string;
  sourceCandidates?: Pick<TravelEvidence, "officialUrl" | "otaUrl">;
  related: { id: string; title: string }[];
};

export type TravelEvidence = {
  officialUrl: string;
  officialFacts: string;
  otaUrl: string;
  otaFacts: string;
  checkedOn: string;
  mapping: string;
  payment: string;
  affiliateUrl: string;
  structure: keyof typeof reservationStructures;
  placement: string;
  impressions?: string;
  clicks: string;
  bookings: string;
  revenue: string;
  publishedUrl: string;
};

export const emptyTravelEvidence: TravelEvidence = {
  officialUrl: "", officialFacts: "", otaUrl: "", otaFacts: "", checkedOn: "",
  mapping: "", payment: "", affiliateUrl: "", structure: "conditions",
  placement: "조건 안내 직후", impressions: "", clicks: "", bookings: "", revenue: "", publishedUrl: "",
};

export function travelPerformance(evidence: TravelEvidence) {
  const count = (value = "") => /^\d+$/.test(value.trim()) ? Number(value.trim()) : undefined;
  const impressions = count(evidence.impressions);
  const clicks = count(evidence.clicks);
  const bookings = count(evidence.bookings);
  const revenue = evidence.revenue.trim().match(/^(\d+(?:\.\d+)?)\s+([A-Z]{3})$/);
  return {
    ctr: impressions && clicks !== undefined && clicks <= impressions ? clicks / impressions : undefined,
    bookings,
    epc: clicks && revenue ? { amount: Number(revenue[1]) / clicks, currency: revenue[2] } : undefined,
  };
}

export function validTravelUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export function travelEvidenceIssues(travel: TravelContext, evidence: TravelEvidence) {
  const issues: string[] = [];
  const checkSource = (url: string, facts: string, name: string) => {
    if (!url && !facts) return;
    if (!validTravelUrl(url) || !facts.trim()) issues.push(name + " URL과 확인 내용을 함께 입력해 주세요.");
  };
  checkSource(evidence.officialUrl, evidence.officialFacts, "공식 자료");
  checkSource(evidence.otaUrl, evidence.otaFacts, "예약 사이트");
  if (!evidence.officialFacts.trim() && !evidence.otaFacts.trim()) issues.push("검색 질문에 답할 수 있는 공식 자료 또는 예약 사이트 확인 내용을 입력해 주세요.");
  if ((evidence.officialFacts.trim() || evidence.otaFacts.trim()) && !evidence.checkedOn) issues.push("출처 확인일을 입력해 주세요.");
  if (evidence.affiliateUrl.trim() && !validTravelUrl(evidence.affiliateUrl)) issues.push("제휴 링크 형식을 확인해 주세요.");
  if (travel.group === "reservation" && evidence.structure === "price" && !evidence.otaFacts.trim() && !evidence.payment.trim()) {
    issues.push("가격 우선 구조를 쓰려면 조회가나 실제 결제 증빙을 입력해 주세요. 가격이 없으면 조건 해결 구조를 선택해 주세요.");
  }
  return issues;
}

export function travelWritingPrompt(travel: TravelContext, evidence: TravelEvidence) {
  const source = (url: string, facts: string) => validTravelUrl(url) && facts.trim() && evidence.checkedOn
    ? [url, evidence.checkedOn, facts.trim()].join(" / ") : "확인 자료 없음";
  return [
    "PICKMOM TRIP " + (travel.templateVersion ?? travelPromptVersion),
    "공통 작성 규칙: 자연스러운 했어요체, 짧은 모바일 문단, 확인된 사실과 자료 출처, 제휴 표시를 지키세요.",
    "아래 기획 정보는 조사할 질문이며 사실 또는 실제 경험의 증거가 아닙니다.",
    travel.brief,
    travelStrategies[travel.group],
    travel.template ? `템플릿 ${travel.template.version}: 본문 ${travel.template.min}~${travel.template.max}자(공백 포함), 사진 목표 ${travel.template.photos}장. 실제 첨부에 맞춰 [사진 1] 형식으로 각각 한 번만 표기하세요. 글자 수를 맞추기 위한 사실은 만들지 마세요.` : "",
    travel.template && validTravelUrl(evidence.affiliateUrl) ? "제휴 고지 문구를 첫 제휴 링크 앞에 그대로 넣으세요: " + travel.template.disclosure : "",
    travel.asset ? productRules[travel.asset] : "",
    travel.group === "reservation" ? "예약 구조: " + reservationStructures[evidence.structure] + ". 가격 우선은 확인된 총액과 조건부터, 조건 해결은 정원·아동 나이·취소 조건부터, 대안 비교는 비교 가능한 대안과 차이부터 시작하세요." : "",
    "공식 자료: " + source(evidence.officialUrl, evidence.officialFacts),
    "예약 사이트 자료: " + source(evidence.otaUrl, evidence.otaFacts),
    "객실·상품명 대응 근거: " + (evidence.mapping.trim() || "없음. 공식명, OTA 상품명, 실제 이용 명칭을 별도로 표시하고 동일 객실로 단정하지 마세요."),
    "과거 실제 결제 증빙: " + (evidence.payment.trim() || "없음. 실제 결제액은 생략하고, 그 금액이 글의 질문에 필수일 때만 결제 금액·통화·포함 항목을 요청하세요."),
    "조회가와 실제 결제액을 구분하세요. 현재가를 쓰려면 확인일, 투숙일, 성인 수·아동 나이, 객실/상품명, 판매처, 총액과 세금·취소 조건을 함께 기록하세요. 불완전한 금액은 생략하세요.",
    validTravelUrl(evidence.affiliateUrl)
      ? "제휴 링크: " + evidence.affiliateUrl.trim() + ". 배치: " + evidence.placement + ". 독자에게 필요한 조건 설명 직후 자연스러운 CTA로 연결하고 제휴 사실을 명확히 밝히세요."
      : "제휴 링크 없음. 제휴 CTA나 제휴 URL을 만들지 마세요.",
    "내부 링크 제안 후보: " + ((travel.template?.internalLinks === false ? [] : travel.related).map((item) => item.title).join(" / ") || "없음") + ". 실제 URL을 모르면 제목만 별도 편집 메모에 제안하세요.",
    "구분 기호 없는 서로 다른 네이버 제목 3개를 titles에 넣고, 자연스러운 했어요체의 연속된 원고를 body에 작성하세요. 소제목과 필요한 사진 위치를 넣고 확인한 출처와 확인일을 글 끝에 적으세요. 별도 editorNotes에는 필요한 추가 확인 사항, 필요하면 최대 12장 사진 계획과 내부 링크 후보를 넣으세요. 첨부되지 않은 사진을 보았다고 쓰지 마세요.",
  ].filter(Boolean).join("\n\n");
}

export function travelDraftIssues(title: string, draft: string, evidence: TravelEvidence) {
  const issues: string[] = [];
  if (!title.trim() || !draft.trim()) issues.push("제목과 본문을 입력해 주세요.");
  if (/[|｜·:：/–—•\r\n]|\s-\s/.test(title)) issues.push("제목의 구분 기호를 빼 주세요.");
  if (/\[[^\]\n]*(?:확인 필요|미확인)[^\]\n]*\]/.test(draft)) issues.push("본문에 남은 미확인 표시를 검토해 주세요.");
  const known = [evidence.affiliateUrl, evidence.officialUrl, evidence.otaUrl].map((url) => url.trim());
  const links = Array.from(draft.matchAll(/https?:\/\/[^\s<>)\]]+/g), ([url]) => url.replace(/[.,;]+$/, ""));
  if (links.some((url) => !validTravelUrl(url) || !known.includes(url))) issues.push("본문에서 사용한 URL을 원본 출처 또는 제휴 링크와 대조해 주세요.");
  if (evidence.affiliateUrl.trim() && links.includes(evidence.affiliateUrl.trim()) && !/제휴|수수료|커미션/.test(draft)) issues.push("제휴 링크에는 제휴 관계를 밝혀 주세요.");
  return issues;
}
