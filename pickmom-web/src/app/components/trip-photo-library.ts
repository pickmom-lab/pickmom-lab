export type TripDestination = { id: string; country: string; region: string; scope?: "country" };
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
  const saved = await transact<TripDestination[]>("destinations", "readonly", store => store.getAll());
  return [nhaTrang, ...saved];
}

export function destinationId(country: string, region: string, scope?: TripDestination["scope"]) {
  const names = [country, region].map(name => name.trim().normalize("NFC").toLocaleLowerCase("ko"));
  if (scope === "country") return "country:" + names[0];
  return names[0] === "베트남" && names[1] === "나트랑" ? nhaTrang.id : JSON.stringify(names);
}

export function saveDestination(country: string, region: string, scope?: TripDestination["scope"]) {
  return transact("destinations", "readwrite", store =>
    store.add({ id: destinationId(country, region, scope), country: country.trim(), region: region.trim(), scope }));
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
