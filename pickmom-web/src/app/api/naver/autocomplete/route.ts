import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim();

  if (!query || query.length < 2) {
    return NextResponse.json({ error: "키워드를 두 글자 이상 입력해 주세요." }, { status: 400 });
  }
  if (query.length > 60) {
    return NextResponse.json({ error: "키워드는 60자 이내로 입력해 주세요." }, { status: 400 });
  }

  const params = new URLSearchParams({
    q: query,
    st: "100",
    r_format: "json",
    r_enc: "UTF-8",
    ans: "2",
    frm: "nx",
    con: "1",
    r_unicode: "0",
    t_koreng: "1",
    run: "2",
    rev: "4",
    q_enc: "UTF-8",
  });

  try {
    const response = await fetch(`https://ac.search.naver.com/nx/ac?${params.toString()}`, {
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent": "Mozilla/5.0 (compatible; PICKMOMLIFE/1.0)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "네이버 자동완성 응답을 가져오지 못했어요. 잠시 후 다시 시도해 주세요." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const rawItems = Array.isArray(data?.items?.[0]) ? data.items[0] : [];
    const suggestions = Array.from(
      new Set(
        rawItems
          .map((item: unknown) => {
            if (Array.isArray(item)) return typeof item[0] === "string" ? item[0].trim() : "";
            return typeof item === "string" ? item.trim() : "";
          })
          .filter((item: string) => item.length > 0)
      )
    );

    return NextResponse.json({
      query,
      source: "NAVER search autocomplete",
      fetchedAt: new Date().toISOString(),
      suggestions,
    });
  } catch (error) {
    console.error("Naver autocomplete request failed:", error);
    return NextResponse.json(
      { error: "네이버 자동완성에 연결하지 못했어요. 잠시 후 다시 시도해 주세요." },
      { status: 502 }
    );
  }
}
