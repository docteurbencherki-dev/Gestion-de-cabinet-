const DB_NAME = 'quran-offline-db';
const DB_VERSION = 2;
const STORE_NAME = 'tracks';

export interface OfflineTrackInfo {
  reciterId: string;
  surahId: string;
  surahNameAr: string;
  surahNameFr: string;
  reciterNameFr: string;
  reciterNameAr: string;
  addedAt: number;
  size: number;
}

export function openQuranDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event: any) => {
      resolve(event.target.result);
    };

    request.onerror = (event: any) => {
      reject(event.target.error);
    };
  });
}

export async function saveOfflineTrack(
  reciterId: string,
  surahId: string,
  blob: Blob,
  meta: {
    surahNameAr: string;
    surahNameFr: string;
    reciterNameFr: string;
    reciterNameAr: string;
  }
): Promise<void> {
  const db = await openQuranDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    const id = `${reciterId}_${surahId}`;
    const data = {
      id,
      reciterId,
      surahId,
      blob,
      ...meta,
      addedAt: Date.now(),
      size: blob.size,
    };

    const request = store.put(data);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = (e: any) => {
      reject(e.target.error);
    };
  });
}

export async function deleteOfflineTrack(reciterId: string, surahId: string): Promise<void> {
  const db = await openQuranDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const id = `${reciterId}_${surahId}`;
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = (e: any) => {
      reject(e.target.error);
    };
  });
}

export async function getOfflineTrackBlob(reciterId: string, surahId: string): Promise<Blob | null> {
  const db = await openQuranDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const id = `${reciterId}_${surahId}`;
    const request = store.get(id);

    request.onsuccess = (event: any) => {
      const result = event.target.result;
      resolve(result ? result.blob : null);
    };

    request.onerror = (e: any) => {
      reject(e.target.error);
    };
  });
}

export async function checkTrackIsOffline(reciterId: string, surahId: string): Promise<boolean> {
  const db = await openQuranDB();
  return new Promise((resolve) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const id = `${reciterId}_${surahId}`;
    const request = store.getKey(id);

    request.onsuccess = (event: any) => {
      resolve(event.target.result !== undefined);
    };

    request.onerror = () => {
      resolve(false);
    };
  });
}

export async function getAllOfflineTracks(): Promise<OfflineTrackInfo[]> {
  const db = await openQuranDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event: any) => {
      const results = event.target.result || [];
      const list: OfflineTrackInfo[] = results.map((r: any) => ({
        reciterId: r.reciterId,
        surahId: r.surahId,
        surahNameAr: r.surahNameAr,
        surahNameFr: r.surahNameFr,
        reciterNameFr: r.reciterNameFr,
        reciterNameAr: r.reciterNameAr,
        addedAt: r.addedAt,
        size: r.size,
      }));
      resolve(list);
    };

    request.onerror = (e: any) => {
      reject(e.target.error);
    };
  });
}
