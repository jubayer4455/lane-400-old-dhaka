// IndexedDB High-Capacity Photo Archive for Rafsan's DSLR Camera (avoids localStorage 5MB quota limits!)

const DB_NAME = 'lane400_photo_archive_db';
const STORE_NAME = 'dslr_photos';
const DB_VERSION = 1;
const MAX_PHOTOS = 12;

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSavedPhotos(fallbackArray = []) {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(list.length ? list : fallbackArray);
      };
      req.onerror = () => resolve(fallbackArray);
    });
  } catch {
    return fallbackArray;
  }
}

export async function saveDslrPhoto(photoObj) {
  const entry = {
    id: photoObj.id || `snap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    ...photoObj,
  };
  try {
    const db = await openDB();
    const existing = await loadSavedPhotos([]);
    const next = [entry, ...existing];
    const toDelete = next.slice(MAX_PHOTOS);
    const kept = next.slice(0, MAX_PHOTOS);

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(entry);
      toDelete.forEach((old) => store.delete(old.id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return kept;
  } catch {
    return [entry];
  }
}

export async function clearSavedPhotos() {
  try {
    const db = await openDB();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
