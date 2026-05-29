const DB_NAME = 'entiti-oneprompt';
const DB_VERSION = 1;
const ASSET_STORE = 'asset-blobs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ASSET_STORE)) {
        db.createObjectStore(ASSET_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAssetBlob(key: string, blob: Blob, mimeType: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, 'readwrite');
    tx.objectStore(ASSET_STORE).put({ key, blob, mimeType, createdAt: new Date().toISOString() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getAssetBlob(key: string): Promise<Blob | undefined> {
  const db = await openDb();
  const record = await new Promise<{ blob: Blob } | undefined>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, 'readonly');
    const request = tx.objectStore(ASSET_STORE).get(key);
    request.onsuccess = () => resolve(request.result as { blob: Blob } | undefined);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return record?.blob;
}

export async function clearAssetBlobs(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, 'readwrite');
    tx.objectStore(ASSET_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
