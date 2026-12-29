// Attachment blobs (photos, documents, audio) are stored in IndexedDB on this device only.
import type { AttachmentRef } from './types';

const DB_NAME = 'blc-life-files';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function saveFile(file: File): Promise<AttachmentRef> {
  const id = 'F-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  await tx('readwrite', (s) => s.put(file, id));
  return { id, name: file.name, type: file.type || 'application/octet-stream', size: file.size };
}

export async function getFile(id: string): Promise<Blob | undefined> {
  return tx('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>);
}

export async function deleteFile(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
}

export async function clearFiles(): Promise<void> {
  await tx('readwrite', (s) => s.clear());
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}

export async function dataUrlToBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  return res.blob();
}

export async function putBlob(id: string, b: Blob): Promise<void> {
  await tx('readwrite', (s) => s.put(b, id));
}
