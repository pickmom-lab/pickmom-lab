"use client";

import { useEffect, useState } from "react";
import { listTripPhotos, type TripPhoto } from "./trip-photo-library";

export default function TripPhotoPicker({ destinationId, disabled, onAdd }: {
  destinationId: string;
  disabled: boolean;
  onAdd: (photo: TripPhoto) => Promise<void>;
}) {
  const [photos, setPhotos] = useState<TripPhoto[]>([]);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    listTripPhotos(destinationId).then(items => {
      if (active) setPhotos(items);
    }).catch(() => {
      if (active) setMessage("여행 사진을 불러올 수 없어요.");
    });
    return () => { active = false; };
  }, [destinationId]);

  const photo = photos.find(item => item.id === selected && item.destinationId === destinationId);
  return <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
    <label>여행 사진 보관함
      <select className="ml-2 max-w-56 rounded border p-2" value={selected} onChange={event => setSelected(event.target.value)}>
        <option value="">사진 선택</option>
        {photos.filter(item => item.destinationId === destinationId).map(item => <option key={item.id} value={item.id}>{item.source} · {item.file.name}</option>)}
      </select>
    </label>
    <button type="button" disabled={disabled || !photo} className="rounded border px-2 py-1 disabled:opacity-50" onClick={async () => {
      if (!photo) return;
      try {
        await onAdd(photo);
        setSelected("");
        setMessage("");
      } catch {
        setMessage("사진을 첨부할 수 없어요.");
      }
    }}>첨부</button>
    {message && <span role="status">{message}</span>}
  </div>;
}
