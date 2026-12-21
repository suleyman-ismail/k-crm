/**
 * IndexedDB binary store for local/cached workspace files (DWG, DXF, PDF, Images).
 * Avoids localStorage 5 MB quota errors and lets the in-app CAD/PDF viewer reopen files instantly.
 * Automatically prunes oldest cached blobs beyond MAX_CACHED_FILES and wipes cleanly on logout.
 */

const FILE_DB_NAME = 'k-crm-files';
const FILE_STORE_NAME = 'blobs';
const MAX_CACHED_FILES = 40;

export interface StoredFileBlob {
  id: string;
  fileName: string;
  mimeType: string;
  buffer: ArrayBuffer;
  savedAt: string;
}

function openFileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB desteklenmiyor'));
      return;
    }
    const req = indexedDB.open(FILE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FILE_STORE_NAME)) {
        db.createObjectStore(FILE_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Dosya deposu açılamadı'));
  });
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.includes(',') ? base64.slice(base64.indexOf(',') + 1) : base64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

async function pruneOldBlobs(db: IDBDatabase): Promise<void> {
  try {
    const items = await new Promise<Array<{ id: string; savedAt: string }>>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readonly');
      const req = tx.objectStore(FILE_STORE_NAME).getAll();
      req.onsuccess = () => {
        const all = (req.result as StoredFileBlob[] | undefined) ?? [];
        resolve(all.map((r) => ({ id: r.id, savedAt: r.savedAt || '' })));
      };
      req.onerror = () => resolve([]);
    });
    if (items.length <= MAX_CACHED_FILES) return;
    items.sort((a, b) => a.savedAt.localeCompare(b.savedAt));
    const toRemove = items.slice(0, items.length - MAX_CACHED_FILES);
    await new Promise<void>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(FILE_STORE_NAME);
      for (const entry of toRemove) {
        store.delete(entry.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Non-fatal cleanup
  }
}

export async function saveLocalFileBlob(
  id: string,
  buffer: ArrayBuffer,
  fileName: string,
  mimeType: string,
): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
      const record: StoredFileBlob = {
        id,
        fileName,
        mimeType,
        buffer,
        savedAt: new Date().toISOString(),
      };
      tx.objectStore(FILE_STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    void pruneOldBlobs(db);
  } catch {
    // Non-fatal in private browsing or test environments without IndexedDB
  }
}

export async function getLocalFileBlob(id: string): Promise<StoredFileBlob | null> {
  try {
    const db = await openFileDb();
    return await new Promise<StoredFileBlob | null>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readonly');
      const req = tx.objectStore(FILE_STORE_NAME).get(id);
      req.onsuccess = () => {
        const res = req.result as StoredFileBlob | undefined;
        resolve(res && res.buffer ? res : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteLocalFileBlob(id: string): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
      tx.objectStore(FILE_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cleanup errors
  }
}

export async function clearAllLocalFileBlobs(): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
      tx.objectStore(FILE_STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cleanup errors
  }
}
