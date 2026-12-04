"use client";

import { useState } from "react";

export type Room = { id: string; label: string; features: string; experience: string; official: string; booking: string; affiliate: string };
type Report = { memo: string; sources: { url: string; title: string }[] };

export function describeRooms(rooms: Room[]) {
  return rooms.filter((room) => room.label.trim()).map((room) => [
    "객실 조사 후보(공식 정원 아님): " + room.label,
    room.features && "확인할 특징: " + room.features,
    room.official && "공식 출처 후보: " + room.official,
    room.booking && "예약 페이지 후보: " + room.booking,
  ].filter(Boolean).join(" / ")).join("\n");
}

export function roomTopics(stay: string, rooms: Room[]) {
  const unique = new Map<string, Room>();
  for (const room of rooms) {
    const key = room.label.normalize("NFKC").replace(/\s/g, "").toLowerCase();
    if (key && !unique.has(key)) unique.set(key, room);
  }
  const named = [...unique.values()];
  const common = "공식명, OTA 상품명, 성인·아동 조건과 침대 구성을 각각 대조";
  const reservation = named.map((room) => ({
    group: "reservation" as const, roomId: room.id, title: `${stay} ${room.label} 예약 전 확인할 객실 조건`,
    keyword: `${stay} ${room.label} 예약 조건`, intent: "우리 일행이 이 객실을 예약할 수 있을까?",
    basis: [common, room.features].filter(Boolean).join(" · "), affiliate: room.affiliate || "숙소 예약 후보",
  }));
  if (!named.length) return [];
  const labels = named.map((room) => room.label).join("와 ");
  return [...reservation, ...(named.length > 1 ? [{
    group: "comparison" as const, title: `${stay} ${labels} 객실 선택 기준`, keyword: `${stay} ${labels} 객실 비교`,
    intent: "동행 구성과 침실 사용 방식에 따라 어떤 객실이 맞을까?", basis: common, affiliate: "",
  }] : []), {
    group: "information" as const, title: `${stay} 가족 객실 예약 전 준비할 인원 정보`,
    keyword: `${stay} 가족 객실 성인 아동 기준`, intent: "아동 나이와 동행 정보를 어떤 기준으로 입력해야 할까?",
    basis: "공식 아동 기준과 침대·엑스트라 베드 정책 확인", affiliate: "",
  }];
}

export function RoomEvidence({ rooms, onChange, query, report, onReport, onPlan }: {
  rooms: Room[]; onChange: (rooms: Room[]) => void; query?: string; report?: Report;
  onReport?: (report: Report, rooms: Room[]) => void; onPlan?: () => void;
}) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function investigate() {
    setBusy(true);
    setStatus("공식 객실과 예약 상품을 대조하고 있어요.");
    try {
      const response = await fetch("/api/openai/travel-research", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "rooms", query: query + "\n" + describeRooms(rooms) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "객실 조사를 완료하지 못했어요.");
      onReport?.(result, rooms);
      setStatus("조사 결과와 출처를 대조해 주세요.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "객실 조사를 완료하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return <details className="space-y-3 rounded-xl border bg-white p-4">
    <summary className="cursor-pointer text-sm font-semibold text-[#493A54]">객실과 예약 근거</summary>
    <p className="text-xs leading-5 text-[#665869]">4인·6인 같은 이름은 조사 후보로 저장돼요. 공식 정원과 상품 대응은 출처에서 확인해 주세요.</p>
    {rooms.map((room, index) => <fieldset key={room.id} disabled={busy} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
      <legend className="px-1 text-xs font-semibold">객실 후보 {index + 1}</legend>
      {([["label", "객실 이름 또는 인원 후보"], ["features", "조사할 차이와 특징"], ["experience", "직접 경험"], ["official", "공식 객실 출처 URL"], ["booking", "예약 상품 출처 URL"], ["affiliate", "제휴 상품명"]] as const).map(([field, label]) =>
        <label key={field} className="text-xs">{label}<input className="mt-1 w-full rounded-lg border p-2 text-sm"
          value={room[field]} onChange={(event) => onChange(rooms.map((item) => item.id === room.id ? { ...item, [field]: event.target.value } : item))} /></label>)}
      <button type="button" className="justify-self-start text-xs text-rose-700" onClick={() => onChange(rooms.filter((item) => item.id !== room.id))}>객실 제외</button>
    </fieldset>)}
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} className="rounded-lg border px-3 py-2 text-xs" onClick={() => onChange([...rooms, { id: crypto.randomUUID(), label: "", features: "", experience: "", official: "", booking: "", affiliate: "" }])}>객실 추가</button>
      {query && <button type="button" disabled={busy || !describeRooms(rooms)} onClick={() => void investigate()} className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40">AI 객실 대조</button>}
      {onPlan && <button type="button" disabled={!describeRooms(rooms)} onClick={onPlan} className="rounded-lg bg-[#665174] px-3 py-2 text-xs text-white disabled:opacity-40">객실 글감 추가</button>}
    </div>
    {status && <p role="status" className="text-xs">{status}</p>}
    {report && <div className="space-y-2 rounded-lg bg-[#F7F3F9] p-3 text-xs leading-6">
      <p className="whitespace-pre-wrap">{report.memo}</p>
      <ul>{report.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="underline">{source.title}</a></li>)}</ul>
    </div>}
  </details>;
}
