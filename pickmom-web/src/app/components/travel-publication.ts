type TrackedTopic = { id: string; status: string; queuedAt?: number };
type SavedPost = { status: string; title: string; url?: string };

export function travelPublicationRows<Series extends { id: string; destination: string; topics: TrackedTopic[] }>(
  series: Series[],
  posts: ReadonlyMap<string, SavedPost>,
) {
  return series.flatMap((item) => item.topics.flatMap((topic: Series["topics"][number]) => {
    if (topic.status !== "작성 예정" && topic.status !== "작성 시작" && topic.status !== "발행 완료") return [];
    const key = item.id + "/" + topic.id;
    const post = posts.get(key);
    const status = topic.status === "발행 완료" ? topic.status : post?.status || topic.status;
    return [{ key, series: item, topic, post, status }];
  })).sort((left, right) => (left.topic.queuedAt ?? 0) - (right.topic.queuedAt ?? 0));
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
