import { NextRequest, NextResponse } from "next/server";
import { countryLabel } from "../../components/trip-geography";

type Place = { name?: string; country_code?: string; admin1?: string };
const normalize = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLowerCase();

export async function GET(request: NextRequest) {
  const region = request.nextUrl.searchParams.get("region")?.trim() ?? "";
  if (region.length < 2 || region.length > 60) {
    return NextResponse.json({ candidates: [] }, { status: 400 });
  }
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name: region, count: "20", language: /[가-힣]/.test(region) ? "ko" : "en" }).toString();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } });
    if (!response.ok) return NextResponse.json({ candidates: [] }, { status: 502 });
    const data = await response.json() as { results?: Place[] };
    const matches = data.results ?? [];
    const exact = matches.filter(place => place.name && normalize(place.name) === normalize(region));
    const unique = new Map<string, { country: string; label: string }>();
    for (const place of exact.length ? exact : matches) {
      const code = place.country_code?.toUpperCase();
      if (!code || !/^[A-Z]{2}$/.test(code) || !place.name || unique.has(code)) continue;
      const country = countryLabel(code);
      unique.set(code, { country, label: [place.name, place.admin1, country].filter(Boolean).join(" · ") });
    }
    const candidates = [...unique.values()];
    return NextResponse.json({ candidates, exactCountry: candidates.length === 1 && exact.length ? candidates[0].country : undefined });
  } catch {
    return NextResponse.json({ candidates: [] }, { status: 502 });
  }
}
