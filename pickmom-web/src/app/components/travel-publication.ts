export function travelPublicationQueue<T extends { id: string; status: string; queuedAt?: number }>(
  seriesId: string,
  topics: T[],
  postStatuses: ReadonlyMap<string, string>,
) {
  return topics
    .filter((topic) => topic.status === "작성 예정" && postStatuses.get(seriesId + "/" + topic.id) !== "발행 완료")
    .sort((left, right) => (left.queuedAt ?? 0) - (right.queuedAt ?? 0));
}

export function isNaverPostUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    if (url.hostname !== "blog.naver.com" && url.hostname !== "m.blog.naver.com") return false;
    if (/^\/[\w-]+\/\d+\/?$/.test(url.pathname)) return true;
    return url.pathname === "/PostView.naver" && /^[\w-]+$/.test(url.searchParams.get("blogId") || "") && /^\d+$/.test(url.searchParams.get("logNo") || "");
  } catch {
    return false;
  }
}
