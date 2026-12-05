"use client";

import { useEffect, useState } from "react";
import { deleteTripPhoto, destinationId, listDestinations, listTripPhotos, nhaTrang, saveDestination, saveTripPhoto, type PhotoSource, type TripDestination, type TripPhoto } from "./trip-photo-library";

const inputClass = "rounded-lg border bg-white px-3 py-2 text-sm";

function PhotoLink({ photo }: { photo: TripPhoto }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo.file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo.file]);
  return <a href={url || undefined} download={photo.file.name} className="inline-flex items-center gap-2 break-all underline">
    {url && photo.file.type !== "image/svg+xml" && <img src={url} alt="" className="h-14 w-20 rounded-md bg-[#F5F1F6] object-cover" />}
    {photo.file.name}
  </a>;
}

export default function TripLibrary({ fixedDestination, onChooseDestination }: {
  fixedDestination?: TripDestination;
  onChooseDestination?: (destination: TripDestination) => void;
}) {
  const [destinations, setDestinations] = useState([nhaTrang]);
  const [selected, setSelected] = useState(fixedDestination ?? nhaTrang);
  const [country, setCountry] = useState(nhaTrang.country);
  const [region, setRegion] = useState("");
  const [photos, setPhotos] = useState<TripPhoto[]>([]);
  const [source, setSource] = useState<PhotoSource>("직접 촬영");
  const [sourceUrl, setSourceUrl] = useState("");
  const [permission, setPermission] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (fixedDestination) return;
    listDestinations().then(setDestinations).catch(() => setFeedback("여행지 목록을 불러올 수 없어요."));
  }, [fixedDestination]);

  useEffect(() => {
    let current = true;
    listTripPhotos(selected.id).then(items => {
      if (current) setPhotos(items);
    }).catch(() => {
      if (current) setFeedback("사진을 불러올 수 없어요.");
    });
    return () => { current = false; };
  }, [selected.id]);

  function select(destination: TripDestination) {
    setSelected(destination);
    setCountry(destination.country);
    setFeedback("");
  }

  async function addDestination() {
    const id = destinationId(country, region);
    const existing = destinations.find(item => item.id === id);
    if (existing) {
      select(existing);
      return;
    }
    setBusy(true);
    try {
      await saveDestination(country, region);
      const items = await listDestinations();
      setDestinations(items);
      const destination = items.find(item => item.id === id);
      if (destination) select(destination);
      setRegion("");
    } catch {
      setFeedback("여행지를 저장할 수 없어요. 이미 등록했는지 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(files: File[]) {
    setBusy(true);
    let saved = 0;
    try {
      for (const file of files.filter(item => item.type.startsWith("image/"))) {
        await saveTripPhoto({
          id: crypto.randomUUID(), destinationId: selected.id, file, source,
          sourceUrl: source === "공식 자료" ? sourceUrl.trim() : "",
          permission: source === "공식 자료" ? permission.trim() : "",
        });
        saved++;
      }
      setFeedback(saved ? `${saved}장 저장했어요.` : "이미지 파일을 선택해 주세요.");
    } catch {
      setFeedback(`사진 ${saved}장을 저장했어요. 이후 파일은 저장 공간과 브라우저 설정을 확인한 뒤 다시 올려 주세요.`);
    } finally {
      try {
        setPhotos(await listTripPhotos(selected.id));
      } catch {
        setFeedback(`사진 ${saved}장을 저장했지만 목록을 새로 불러올 수 없어요.`);
      } finally {
        setBusy(false);
      }
    }
  }

  async function remove(photo: TripPhoto) {
    if (!window.confirm(`${photo.file.name}을 사진 보관함에서 삭제할까요?`)) return;
    setBusy(true);
    try {
      await deleteTripPhoto(photo.id);
      setPhotos(items => items.filter(item => item.id !== photo.id));
    } catch {
      setFeedback("사진을 삭제할 수 없어요.");
    } finally {
      setBusy(false);
    }
  }

  const countries = Array.from(new Set(destinations.map(item => item.country))).sort((a, b) => a.localeCompare(b, "ko"));
  const visiblePhotos = photos.filter(item => item.destinationId === selected.id);
  return <details className="rounded-2xl border bg-white p-5" open>
    <summary className="cursor-pointer font-semibold">{fixedDestination ? "사진 보관함" : "여행지와 사진"}</summary>
    <div className={fixedDestination ? "mt-4" : "mt-4 grid gap-4 md:grid-cols-2"}>
      {!fixedDestination && <div className="space-y-3">
        <label className="block text-sm">여행지
          <select className={`${inputClass} mt-1 w-full`} value={selected.id} disabled={busy} onChange={event => {
            const destination = destinations.find(item => item.id === event.target.value);
            if (destination) select(destination);
          }}>
            {countries.map(name => <optgroup key={name} label={name}>
              {destinations.filter(item => item.country === name).map(item => <option key={item.id} value={item.id}>{item.region}</option>)}
            </optgroup>)}
          </select>
        </label>
        {onChooseDestination && <button type="button" className={inputClass} onClick={() => onChooseDestination(selected)}>이 여행지로 시리즈 기획</button>}
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); void addDestination(); }}>
          <label className="block text-sm">국가
            <input className={`${inputClass} mt-1 w-full`} list="trip-country-options" required value={country} onChange={event => setCountry(event.target.value)} />
          </label>
          <datalist id="trip-country-options">{countries.map(name => <option key={name} value={name} />)}</datalist>
          <label className="block text-sm">추가할 지역
            <input className={`${inputClass} mt-1 w-full`} required value={region} onChange={event => setRegion(event.target.value)} placeholder="예: 푸꾸옥" />
          </label>
          <button className={inputClass} disabled={busy || !country.trim() || !region.trim()}>여행지 추가</button>
        </form>
      </div>}
      <div className="space-y-2">
        <h3 className="font-semibold">{selected.country} / {selected.region} 사진</h3>
        <p className="text-xs leading-5">직접 촬영한 원본을 올려 주세요. 선택한 여행지에 저장되며 사진 내용 분류와 글 매칭은 직접 합니다. 사진은 이 브라우저에 저장됩니다.</p>
        <label className="block text-sm">사진 출처
          <select className={`${inputClass} ml-2`} value={source} disabled={busy} onChange={event => setSource(event.target.value as PhotoSource)}>
            <option>직접 촬영</option><option>공식 자료</option>
          </select>
        </label>
        {source === "공식 자료" && <>
          <label className="block text-sm">원본 주소<input type="url" className={`${inputClass} mt-1 w-full`} value={sourceUrl} onChange={event => setSourceUrl(event.target.value)} /></label>
          <label className="block text-sm">이용 허락 근거<input className={`${inputClass} mt-1 w-full`} value={permission} onChange={event => setPermission(event.target.value)} /></label>
        </>}
        <input type="file" accept="image/*" multiple aria-label="여행지 사진 추가" disabled={busy || (source === "공식 자료" && (!/^https?:\/\/[^\s]+$/i.test(sourceUrl.trim()) || !permission.trim()))} onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length) void upload(files);
        }} />
        <ul className="space-y-2">
          {visiblePhotos.map(photo => <li key={photo.id} className="rounded-lg border p-2 text-xs">
            <PhotoLink photo={photo} /> · {photo.source}
            <button type="button" disabled={busy} onClick={() => void remove(photo)} className="ml-2 text-rose-700">삭제</button>
            {photo.source === "공식 자료" && <p className="mt-1 break-all">{photo.sourceUrl} · {photo.permission}</p>}
          </li>)}
        </ul>
        {visiblePhotos.length > 0 && <p className="text-xs">연결된 여행시리즈의 글쓰기 화면에서 사진을 선택하거나 파일명을 눌러 내려받을 수 있어요.</p>}
        {feedback && <p role="status" className="text-sm">{feedback}</p>}
      </div>
    </div>
  </details>;
}
