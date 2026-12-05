export type TopicGroup = "information" | "comparison" | "reservation";

const groupLabels = {
  "정보형": "information",
  "비교형": "comparison",
  "예약형": "reservation",
  "예약유도형": "reservation",
} as const;

export function getTravelTopicGroup(topic: { title: string; keyword: string; group?: string; kind?: string }): TopicGroup {
  const title = topic.title.trim();
  const search = title + " " + topic.keyword;
  if (topic.kind === "할인·특가형" || /특가|할인(?!마트)|쿠폰|프로모션/.test(search)) return "reservation";
  if (/비교|차이|장단점|\bvs\.?\s|어디가 더/i.test(title)) return "comparison";
  if (/(?:예약|예매|구매)\s*(?:방법|조건|전|팁|절차|가능|하는 법)|특가|할인코드|취소\s*(?:조건|정책)/i.test(search)) return "reservation";
  if (/객실|룸타입|리조트|숙박|호텔|티타임|그린피|패키지/.test(search) &&
      /정원|투숙\s*조건|아동\s*요금|숙박\s*비용|객실\s*(?:조건|요금)|예약|가격|몇\s*인/.test(title)) return "reservation";
  if (topic.group === "comparison") return "comparison";
  if (topic.group === "reservation" || /(?:예약|예매)\s*$/.test(search)) return "reservation";
  if (topic.group === "information") return "information";
  return topic.kind === "비교·구매형" ? "comparison" : "information";
}

export function parseTravelTopicSuggestions(memo: string, limit = 15) {
  const suggestions: { title: string; keyword: string; intent: string; group: TopicGroup }[] = [];
  const keywords = new Set<string>();
  for (const line of memo.split("\n")) {
    const row = line.replace(/[*`]/g, "").match(/글감\s*\|\s*(정보형|비교형|예약유도형|예약형)\s*\|([^|]+)\|([^|]+)\|([^|]+)/);
    if (!row) continue;
    const [, label, rawKeyword, rawTitle, rawIntent] = row;
    const [keyword, title, intent] = [rawKeyword, rawTitle, rawIntent].map((value) => value.trim());
    const key = keyword.toLowerCase().replace(/\s+/g, "");
    if (!key || !title || !intent || keywords.has(key) || keyword.length > 100 || title.length > 150) continue;
    const group = getTravelTopicGroup({ title, keyword, group: groupLabels[label as keyof typeof groupLabels] });
    suggestions.push({ keyword, title, intent: intent.slice(0, 180), group });
    keywords.add(key);
    if (suggestions.length >= limit) break;
  }
  return suggestions;
}
