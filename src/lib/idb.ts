// Mini wrapper sobre IndexedDB pensado para guardar imágenes (Blob) por bloque.
// Evitamos dependencias externas: la API nativa es suficiente para nuestro caso.
//
// Esquema:
//   DB:  story-images-db
//   Store: "images" (keyPath: "id" autoincrement)
//          índice "key" -> agrupa imágenes por bloque (storageKey)
//          campo "order" -> mantiene el orden dentro del bloque
//          campo "blob" -> el archivo (ya comprimido)
//          campo "type" -> mime type
//
// La API expuesta es lo más cercana posible a un "array por clave" para que el
// resto del código no se entere de IndexedDB.

const DB_NAME = "story-images-db";
const DB_VERSION = 1;
const STORE = "images";

let dbPromise: Promise<IDBDatabase> | null = null;

function isBrowser() {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

function openDB(): Promise<IDBDatabase> {
  if (!isBrowser()) return Promise.reject(new Error("IndexedDB no disponible"));
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const os = db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        os.createIndex("key", "key", { unique: false });
        os.createIndex("key_order", ["key", "order"], { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("IndexedDB bloqueada por otra pestaña"));
  });
  return dbPromise;
}

type Row = {
  id?: number;
  key: string;
  order: number;
  type: string;
  blob: Blob;
};

function tx(db: IDBDatabase, mode: IDBTransactionMode) {
  const t = db.transaction(STORE, mode);
  return { t, store: t.objectStore(STORE) };
}

function done(t: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error ?? new Error("IDB tx aborted"));
  });
}

export async function idbList(key: string): Promise<Row[]> {
  const db = await openDB();
  const { store } = tx(db, "readonly");
  const idx = store.index("key");
  return new Promise((resolve, reject) => {
    const req = idx.getAll(IDBKeyRange.only(key));
    req.onsuccess = () => {
      const rows = (req.result as Row[]).slice().sort((a, b) => a.order - b.order);
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function idbAppend(key: string, blobs: Blob[]): Promise<number> {
  if (!blobs.length) return 0;
  const db = await openDB();
  const { t, store } = tx(db, "readwrite");

  // Calculamos el order base actual.
  const idx = store.index("key");
  const baseOrder = await new Promise<number>((resolve, reject) => {
    const req = idx.openCursor(IDBKeyRange.only(key), "prev");
    req.onsuccess = () => {
      const c = req.result;
      resolve(c ? (c.value as Row).order + 1 : 0);
    };
    req.onerror = () => reject(req.error);
  });

  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    const row: Row = { key, order: baseOrder + i, type: b.type || "image/jpeg", blob: b };
    store.add(row);
  }

  await done(t);
  return blobs.length;
}

export async function idbRemoveAt(key: string, index: number): Promise<void> {
  const rows = await idbList(key);
  if (index < 0 || index >= rows.length) return;
  const target = rows[index];
  if (target?.id == null) return;
  const db = await openDB();
  const { t, store } = tx(db, "readwrite");
  store.delete(target.id);
  await done(t);
}

export async function idbReplaceAll(key: string, blobs: Blob[]): Promise<void> {
  const db = await openDB();
  const { t, store } = tx(db, "readwrite");
  const idx = store.index("key");
  await new Promise<void>((resolve, reject) => {
    const req = idx.openCursor(IDBKeyRange.only(key));
    req.onsuccess = () => {
      const c = req.result;
      if (c) {
        c.delete();
        c.continue();
      } else resolve();
    };
    req.onerror = () => reject(req.error);
  });
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    store.add({ key, order: i, type: b.type || "image/jpeg", blob: b } as Row);
  }
  await done(t);
}

export async function idbSetOrder(key: string, blobsInOrder: Blob[]): Promise<void> {
  return idbReplaceAll(key, blobsInOrder);
}

export async function idbClear(key: string): Promise<void> {
  return idbReplaceAll(key, []);
}

export async function idbCountAll(): Promise<number> {
  const db = await openDB();
  const { store } = tx(db, "readonly");
  return new Promise((resolve, reject) => {
    const req = store.count();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (!isBrowser() || !navigator.storage?.estimate) return null;
  try {
    const e = await navigator.storage.estimate();
    return { usage: e.usage ?? 0, quota: e.quota ?? 0 };
  } catch {
    return null;
  }
}
