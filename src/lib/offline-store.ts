// IndexedDB-backed offline store for Fieldly drafts, photo blobs, private interview clips, and traffic checkpoints

import { LocalDraft } from "./domain";

const DB_NAME = "fieldly_offline_v1";
const DB_VERSION = 1;

const STORES = {
  DRAFTS: "drafts",
  PHOTOS: "photos",
  CLIPS: "clips",
  TRAFFIC: "traffic_checkpoints",
} as const;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable in this environment."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.DRAFTS)) {
        db.createObjectStore(STORES.DRAFTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.PHOTOS)) {
        db.createObjectStore(STORES.PHOTOS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.CLIPS)) {
        db.createObjectStore(STORES.CLIPS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.TRAFFIC)) {
        db.createObjectStore(STORES.TRAFFIC, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB."));
  });
}

async function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return await new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const request = fn(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB transaction failed."));
    tx.oncomplete = () => db.close();
  });
}

export async function saveLocalDraft(draft: LocalDraft): Promise<void> {
  await runTx(STORES.DRAFTS, "readwrite", (s) => s.put(draft));
}

export async function getLocalDraft(id: string): Promise<LocalDraft | undefined> {
  return await runTx(STORES.DRAFTS, "readonly", (s) => s.get(id));
}

export async function listLocalDrafts(ownerId?: string): Promise<LocalDraft[]> {
  const all = await runTx<LocalDraft[]>(STORES.DRAFTS, "readonly", (s) => s.getAll());
  const filtered = ownerId ? all.filter((d) => d.owner_id === ownerId) : all;
  return filtered.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function deleteLocalDraft(id: string): Promise<void> {
  await runTx(STORES.DRAFTS, "readwrite", (s) => s.delete(id));
}

export async function savePhotoBlob(id: string, blob: Blob): Promise<void> {
  await runTx(STORES.PHOTOS, "readwrite", (s) => s.put({ id, blob, savedAt: Date.now() }));
}

export async function getPhotoBlob(id: string): Promise<Blob | null> {
  const row = await runTx<{ id: string; blob: Blob } | undefined>(STORES.PHOTOS, "readonly", (s) =>
    s.get(id)
  );
  return row?.blob ?? null;
}

export async function deletePhotoBlob(id: string): Promise<void> {
  await runTx(STORES.PHOTOS, "readwrite", (s) => s.delete(id));
}

export async function saveAudioClipBlob(id: string, blob: Blob): Promise<void> {
  await runTx(STORES.CLIPS, "readwrite", (s) => s.put({ id, blob, savedAt: Date.now() }));
}

export async function getAudioClipBlob(id: string): Promise<Blob | null> {
  const row = await runTx<{ id: string; blob: Blob } | undefined>(STORES.CLIPS, "readonly", (s) =>
    s.get(id)
  );
  return row?.blob ?? null;
}

export async function deleteAudioClipBlob(id: string): Promise<void> {
  await runTx(STORES.CLIPS, "readwrite", (s) => s.delete(id));
}

export async function saveTrafficCheckpoint(id: string, payload: Record<string, unknown>): Promise<void> {
  await runTx(STORES.TRAFFIC, "readwrite", (s) => s.put({ id, payload, savedAt: Date.now() }));
}

export async function getTrafficCheckpoint(id: string): Promise<Record<string, unknown> | null> {
  const row = await runTx<{ id: string; payload: Record<string, unknown> } | undefined>(
    STORES.TRAFFIC,
    "readonly",
    (s) => s.get(id)
  );
  return row?.payload ?? null;
}
