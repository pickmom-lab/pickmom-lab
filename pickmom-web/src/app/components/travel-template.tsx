"use client";

import { useEffect, useState } from "react";
import type { TopicGroup } from "./travel-topic-intent";

export type WritingTemplate = {
  version: string; min: number; max: number; photos: number; font: string; size: number;
  align: "left" | "center"; spacing: number; placement: string; disclosure: string; internalLinks: boolean;
};

export const defaults: Record<TopicGroup, WritingTemplate> = Object.fromEntries(
  (["reservation", "comparison", "information"] as const).map((group) => [group, {
    version: group + "-1", min: group === "reservation" ? 1800 : 1200, max: group === "reservation" ? 2400 : 2200,
    photos: group === "reservation" ? 12 : 8, font: "나눔고딕", size: 16, align: "left", spacing: 16,
    placement: group === "reservation" ? "객실·가격 조건 설명 직후 및 글 끝" : "관련 조건 설명 직후",
    disclosure: "이 글에는 제휴 링크가 포함되어 있으며, 예약 시 수수료를 받을 수 있습니다.", internalLinks: true,
  }]),
) as Record<TopicGroup, WritingTemplate>;

const key = (group: TopicGroup, scope?: string) => ["pickmom-travel-template", scope, group].filter(Boolean).join("-");

export function readTemplate(group: TopicGroup, scope?: string): WritingTemplate {
  try {
    const history = JSON.parse(localStorage.getItem(key(group, scope)) || "[]") as WritingTemplate[];
    return history.at(-1) || defaults[group];
  } catch {
    return defaults[group];
  }
}

export function TemplateSettings({ storageScope: scope, initiallyOpen = false }: { storageScope?: string; initiallyOpen?: boolean } = {}) {
  const [group, setGroup] = useState<TopicGroup>("reservation");
  const [draft, setDraft] = useState(() => defaults.reservation);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(initiallyOpen);
  useEffect(() => { if (initiallyOpen) setDraft(readTemplate("reservation", scope)); }, [initiallyOpen, scope]);
  const update = (patch: Partial<WritingTemplate>) => { setDraft((old) => ({ ...old, ...patch })); setStatus(""); };
  function save() {
    if (draft.min < 1 || draft.max < draft.min || draft.max > 10000 || draft.photos < 0 || draft.photos > 12 || draft.size < 10 || draft.size > 30 || draft.spacing < 0 || draft.spacing > 60 || !draft.font.trim() || !draft.disclosure.trim() || !draft.placement.trim()) {
      setStatus("글자 수·사진 0~12장·글꼴과 제휴 규칙을 확인해 주세요.");
      return;
    }
    try {
      const history = JSON.parse(localStorage.getItem(key(group, scope)) || "[]") as WritingTemplate[];
      const next = { ...draft, version: group + "-" + crypto.randomUUID() };
      localStorage.setItem(key(group, scope), JSON.stringify([...history, next]));
      setDraft(next);
      setStatus("새 버전을 저장했어요. 이후 선택하는 글에 적용돼요.");
    } catch {
      setStatus("브라우저에 템플릿을 저장하지 못했어요.");
    }
  }
  return <details open={initiallyOpen || undefined} className="space-y-3 rounded-xl border bg-white p-4" onToggle={(event) => {
    if (event.currentTarget.open && !open) { setDraft(readTemplate(group, scope)); setOpen(true); }
  }}>
    <summary className="cursor-pointer text-sm font-semibold text-[#493A54]">글 유형별 네이버 작성 템플릿</summary>
    <select aria-label="글 유형" className="rounded-lg border p-2 text-sm" value={group} onChange={(event) => {
      const next = event.target.value as TopicGroup; setGroup(next); setDraft(readTemplate(next, scope)); setStatus("");
    }}><option value="reservation">예약유도형</option><option value="comparison">비교형</option><option value="information">정보형</option></select>
    <p className="text-xs text-[#665869]">예약유도형 1,800~2,400자와 사진 12장은 비교 실험을 위한 초기 기준이에요.</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {([["min", "최소 글자 수"], ["max", "최대 글자 수"], ["photos", "목표 사진 수"], ["size", "글자 크기"], ["spacing", "문단 여백"]] as const).map(([field, label]) =>
        <label className="text-xs" key={field}>{label}<input type="number" className="mt-1 w-full rounded border p-2 text-sm" value={draft[field]} onChange={(event) => update({ [field]: Number(event.target.value) })} /></label>)}
      <label className="text-xs">정렬<select className="mt-1 w-full rounded border p-2 text-sm" value={draft.align} onChange={(event) => update({ align: event.target.value as WritingTemplate["align"] })}><option value="left">왼쪽</option><option value="center">가운데</option></select></label>
    </div>
    {([["font", "글꼴"], ["placement", "제휴 링크 위치"], ["disclosure", "제휴 고지 문구"]] as const).map(([field, label]) =>
      <label key={field} className="block text-xs">{label}<input className="mt-1 w-full rounded border p-2 text-sm" value={draft[field]} onChange={(event) => update({ [field]: event.target.value })} /></label>)}
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={draft.internalLinks} onChange={(event) => update({ internalLinks: event.target.checked })} />내부 링크 후보 제안</label>
    <button type="button" className="rounded-lg bg-[#665174] px-3 py-2 text-xs text-white" onClick={save}>새 버전 저장</button>
    {status && <p role="status" className="text-xs">{status}</p>}
  </details>;
}
