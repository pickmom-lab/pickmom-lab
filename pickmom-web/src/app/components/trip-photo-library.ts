export type TripDestination = { id: string; country: string; region: string; scope?: "country"; parentId?: string; itinerary?: string[] };
export type PhotoSource = "직접 촬영" | "공식 자료";
export type TripPhoto = {
  id: string;
  destinationId: string;
  file: File;
  source: PhotoSource;
  sourceUrl: string;
  permission: string;
};

export const nhaTrang: TripDestination = { id: "vn-nha-trang", country: "베트남", region: "나트랑" };
type DestinationRecord = TripDestination | { id: string; deleted: true };

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("pickmom-trip-library", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("destinations", { keyPath: "id" });
      const photos = request.result.createObjectStore("photos", { keyPath: "id" });
      photos.createIndex("destinationId", "destinationId");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(
  name: "destinations" | "photos",
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openLibrary();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(name, mode);
      const request = operation(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function listDestinations(): Promise<TripDestination[]> {
  const records = await transact<DestinationRecord[]>("destinations", "readonly", store => store.getAll());
  const saved = records.filter((item): item is TripDestination => !("deleted" in item));
  const barcelona = saved.find(item => item.country === "스페인" && item.region === "바르셀로나");
  const mallorca = barcelona && saved.find(item => item.country === "스페인" && item.region === "마요르카" && item.parentId === barcelona.id);
  if (barcelona && mallorca) {
    const groupId = destinationId("스페인", "스페인", "country");
    if (!saved.some(item => item.id === groupId)) saved.push({ id: groupId, country: "스페인", region: "스페인", scope: "country", itinerary: ["바르셀로나", "마요르카"] });
    saved[saved.indexOf(mallorca)] = { ...mallorca, parentId: groupId };
  }
  return records.some(item => item.id === nhaTrang.id) ? saved : [nhaTrang, ...saved];
}

export function destinationId(country: string, region: string, scope?: TripDestination["scope"]) {
  const names = [country, region].map(name => name.trim().normalize("NFC").toLocaleLowerCase("ko"));
  if (scope === "country") return "country:" + names[0];
  return names[0] === "베트남" && names[1] === "나트랑" ? nhaTrang.id : JSON.stringify(names);
}

export function saveDestination(country: string, region: string, scope?: TripDestination["scope"]) {
  return saveDestinations([{ id: destinationId(country, region, scope), country: country.trim(), region: region.trim(), scope }]);
}

export function saveDestinations(items: readonly [TripDestination, ...TripDestination[]]) {
  return transact("destinations", "readwrite", store => {
    const [first, ...rest] = items;
    const request = store.put(first);
    rest.forEach(item => store.put(item));
    return request;
  });
}

export async function deleteDestination(id: string) {
  const db = await openLibrary();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(["destinations", "photos"], "readwrite");
      const destinations = transaction.objectStore("destinations");
      if (id === nhaTrang.id) {
        // Keep the built-in project from being seeded again on refresh.
        destinations.put({ id, deleted: true } satisfies DestinationRecord);
      } else {
        destinations.delete(id);
      }
      const photos = transaction.objectStore("photos");
      const cursor = photos.index("destinationId").openKeyCursor(IDBKeyRange.only(id));
      cursor.onsuccess = () => {
        if (!cursor.result) return;
        photos.delete(cursor.result.primaryKey);
        cursor.result.continue();
      };
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function listTripPhotos(destination: string) {
  return transact<TripPhoto[]>("photos", "readonly", store => store.index("destinationId").getAll(destination));
}

export function saveTripPhoto(photo: TripPhoto) {
  return transact("photos", "readwrite", store => store.add(photo));
}

export function deleteTripPhoto(id: string) {
  return transact("photos", "readwrite", store => store.delete(id));
}

/** Selected personal photos are attached before starting the planning job. Stable IDs permit safe retry. */
export async function saveTripPhotosForDestination(destination:TripDestination,photos:readonly {id:string;file:File}[]) {
  if(!photos.length)return;
  const db=await openLibrary();
  try {
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(["destinations","photos"],"readwrite");
      tx.objectStore("destinations").put(destination);
      const store=tx.objectStore("photos");
      for(const photo of photos)store.put({id:photo.id,destinationId:destination.id,file:photo.file,source:"직접 촬영",sourceUrl:"",permission:""} satisfies TripPhoto);
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      tx.onerror=()=>reject(tx.error);
    });
  } finally {db.close();}
}
