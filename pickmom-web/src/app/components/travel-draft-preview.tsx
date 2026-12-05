"use client";

import { useState, Fragment } from "react";
import { correctTravelPhoto } from "./travel-photo-correction";
import type { WritingTemplate } from "./travel-template";
import { validTravelUrl, type TravelEvidence } from "./travel-writing";

type Photo = { id: string; src: string; caption: string };

export default function TravelDraftPreview({ title, draft, photos, template, evidence }: {
  title: string; draft: string; photos: Photo[]; template: WritingTemplate; evidence: TravelEvidence;
}) {
  const [transfer, setTransfer] = useState(false);
  const [status, setStatus] = useState("");
  const [correcting, setCorrecting] = useState(false);
  const [corrected, setCorrected] = useState<Record<string,{original:string;src:string}>>({});
  const photoSrc=(photo:Photo)=>corrected[photo.id]?.original===photo.src?corrected[photo.id].src:photo.src;
  async function correctPhotos(){
    if(correcting)return;
    setCorrecting(true);
    const next:Record<string,{original:string;src:string}>={};let failed=0;
    try {
      for(const photo of photos.slice(0,15)){
        try{next[photo.id]={original:photo.src,src:await correctTravelPhoto(photo.src)};}catch{failed++;}
      }
      setCorrected(next);
      setStatus(`기본 보정 ${Object.keys(next).length}장 · 실패 ${failed}장${photos.length>15?" · 처음 15장만 적용":""}. 원본은 유지합니다.`);
    } finally {setCorrecting(false);}
  }
  const body = draft.replace(/\[사진\s*\d+\]/g, "").trim();
  const count = Array.from(body).length;
  const sources = [evidence.officialUrl, evidence.otaUrl].filter(validTravelUrl);
  const parts = draft.split(/(\[사진\s*\d+\])/g);
  const used = new Set<number>();
  const renderPhoto = (photo: Photo, index: number) => <figure key={photo.id} style={{ marginBottom: template.spacing }}>
    {/* Existing photo inputs are local data URLs. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoSrc(photo)} alt={photo.caption || `첨부 사진 ${index + 1}`} className="h-auto w-full rounded-lg" />
    {photo.caption && <figcaption className="mt-1 text-xs text-[#665869]">{photo.caption}</figcaption>}
  </figure>;
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("복사했어요.");
    } catch {
      setStatus("자동 복사를 사용할 수 없어요. 아래 내용을 선택해 복사해 주세요.");
    }
  }
  return <section className="mt-5 space-y-4 rounded-2xl border bg-[#F8F5F9] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-semibold text-[#493A54]">모바일 원고 미리보기</h4>
      <p className="text-xs text-[#665869]">{count.toLocaleString("ko-KR")}자 · 사진 {photos.length}장</p>
    </div>
    <ul className="space-y-1 text-xs text-[#665869]">
      {(count < template.min || count > template.max) && <li>본문 목표 {template.min.toLocaleString("ko-KR")}~{template.max.toLocaleString("ko-KR")}자</li>}
      {photos.length !== template.photos && <li>사진 목표 {template.photos}장</li>}
      {photos.some((photo) => !photo.caption.trim()) && <li>설명이 비어 있는 사진을 확인해 주세요.</li>}
      {validTravelUrl(evidence.affiliateUrl) && (!draft.includes(template.disclosure) || !draft.includes(evidence.affiliateUrl)) &&
        <li>제휴 고지 문구와 제휴 링크를 본문에서 확인해 주세요.</li>}
    </ul>
    {photos.length>0&&<div className="flex flex-wrap items-center gap-2 text-xs"><button type="button" disabled={correcting} onClick={()=>void correctPhotos()} className="rounded-lg border bg-white px-3 py-2 disabled:opacity-50">{correcting?"사진별 밝기·색상 분석 중…":"사진 기본 자동 보정"}</button><button type="button" disabled={correcting||!Object.keys(corrected).length} onClick={()=>{setCorrected({});setStatus("원본 보기로 전환했어요.");}} className="rounded-lg border bg-white px-3 py-2 disabled:opacity-50">원본으로 보기</button><span>사진별 분석 · 최대 1600px · 기기에서만 처리</span></div>}
    {status&&!transfer&&<p role="status" className="text-xs">{status}</p>}
    <article className="mx-auto max-w-[390px] break-words rounded-xl bg-white p-4 leading-relaxed shadow-sm"
      style={{ fontFamily: template.font + ", sans-serif", fontSize: template.size, textAlign: template.align }}>
      <h5 className="mb-4 text-lg font-bold">{title || "제목 입력 전"}</h5>
      {parts.map((part, index) => {
        const marker = /^\[사진\s*(\d+)\]$/.exec(part);
        if (!marker) return <Fragment key={index}>{part.trim().split(/\n\s*\n/).filter(Boolean).map((paragraph, position) =>
          <p className="whitespace-pre-line" key={position} style={{ marginBottom: template.spacing }}>{paragraph}</p>)}</Fragment>;
        const photoIndex = Number(marker[1]) - 1;
        if (used.has(photoIndex) || !photos[photoIndex]) return <p key={index} className="text-xs text-rose-700">사진 {marker[1]} 위치 확인</p>;
        used.add(photoIndex);
        return renderPhoto(photos[photoIndex], photoIndex);
      })}
      {photos.map((photo, index) => used.has(index) ? null : renderPhoto(photo, index))}
    </article>
    <div className="space-y-1 text-xs leading-5 text-[#665869]">
      <p>출처 확인일 · {evidence.checkedOn || "미입력"}</p>
      {sources.map((url) => <a className="block break-all underline" key={url} href={url} target="_blank" rel="noreferrer">{url}</a>)}
      <p className="whitespace-pre-line">예약 사이트 조회 조건 · {evidence.otaFacts || "미입력"}</p>
      <p className="whitespace-pre-line">과거 실결제 증빙 · {evidence.payment || "미입력"}</p>
    </div>
    <button type="button" onClick={() => setTransfer((open) => !open)} aria-expanded={transfer}
      className="rounded-lg bg-[#665174] px-4 py-3 text-sm font-semibold text-white">네이버로 옮기기</button>
    {transfer && <div className="space-y-3 rounded-xl border bg-white p-3 text-xs leading-5">
      <p>제목과 본문을 각각 붙여넣고 사진 위치에 사진을 첨부하세요. 스마트에디터 상단의 저장을 누른 뒤 임시저장 목록에서 글을 확인하세요.</p>
      <p>편집 설정 · {template.font} / {template.size}px / {template.align === "left" ? "왼쪽" : "가운데"} 정렬 / 문단 여백 {template.spacing}px</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border px-3 py-2" onClick={() => void copy(title)}>제목 복사</button>
        <button type="button" className="rounded border px-3 py-2" onClick={() => void copy(draft)}>본문 복사</button>
        <a className="rounded border px-3 py-2" href="https://blog.naver.com/" target="_blank" rel="noreferrer">네이버 블로그 열기</a>
      </div>
      {status && <p role="status">{status}</p>}
      <label className="block">복사용 제목<input readOnly className="w-full rounded border p-2" value={title} onFocus={(event) => event.currentTarget.select()} /></label>
      <label className="block">복사용 본문<textarea readOnly className="w-full rounded border p-2" rows={6} value={draft} onFocus={(event) => event.currentTarget.select()} /></label>
      {photos.length > 0 && <ol className="list-decimal space-y-1 pl-5">{photos.map((photo, index) =>
        <li key={photo.id}><a href={photoSrc(photo)} download={`pickmom-photo-${index + 1}.jpg`} className="underline">사진 {index + 1} 저장</a>{photo.caption && " · " + photo.caption}</li>)}</ol>}
    </div>}
  </section>;
}
