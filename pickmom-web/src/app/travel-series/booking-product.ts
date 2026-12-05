export const productStages = {
  "숙소·객실": "숙소 예약",
  "패키지여행": "일정과 예산",
  "투어·입장권": "현지 액티비티",
  "교통상품": "현지 여행",
} as const;

export type ProductCategory = keyof typeof productStages;
export type BookingProduct = { category: ProductCategory; name: string; url: string; decision: string };

export function buildProductTopic(region: string, input: BookingProduct) {
  const name = input.name.trim();
  const decision = input.decision.trim();
  const title = region + " " + name + ", " + decision;
  let url: URL;
  try {
    url = new URL(input.url.trim());
  } catch {
    return undefined;
  }
  if (!Object.hasOwn(productStages, input.category) || name.length < 3 || name.length > 120 ||
    decision.length < 5 || title.length > 140 || url.protocol !== "https:" ||
    url.username || url.password || !url.hostname.includes(".")) return undefined;

  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(key) || /^(gclid|fbclid)$/i.test(key)) url.searchParams.delete(key);
  }
  return {
    title,
    keyword: region + " " + name,
    kind: "예약형" as const,
    stage: productStages[input.category],
    status: "예정" as const,
    note: decision,
    reviewFocus: decision,
    evidence: [{ title: "직접 확인한 공식 상품 안내", url: url.href }],
  };
}

