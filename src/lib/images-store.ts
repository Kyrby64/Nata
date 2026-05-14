import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { compressImage, dataUrlToBlob } from "./image-compress";
import { idbAppend, idbClear, idbList, idbRemoveAt, idbReplaceAll } from "./idb";

// Notificación entre instancias del hook que comparten storageKey.
const listeners = new Map<string, Set<() => void>>();
function notify(key: string) {
  listeners.get(key)?.forEach((l) => l());
}

// Cache global de URLs para no estar re-creando blob URLs en cada render.
// Mapa de id-de-blob -> object URL.
type Entry = { url: string; refCount: number };
const urlCache = new Map<Blob, Entry>();

function getUrl(blob: Blob): string {
  let e = urlCache.get(blob);
  if (e) {
    e.refCount++;
    return e.url;
  }
  const url = URL.createObjectURL(blob);
  urlCache.set(blob, { url, refCount: 1 });
  return url;
}

function releaseUrl(blob: Blob) {
  const e = urlCache.get(blob);
  if (!e) return;
  e.refCount--;
  if (e.refCount <= 0) {
    URL.revokeObjectURL(e.url);
    urlCache.delete(blob);
  }
}

// Migración perezosa desde el viejo localStorage (Data URLs JSON).
const migrated = new Set<string>();
async function migrateLegacy(key: string) {
  if (migrated.has(key)) return;
  migrated.add(key);
  if (typeof localStorage === "undefined") return;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return;
  }
  if (!raw) return;

  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr) || arr.length === 0) {
      localStorage.removeItem(key);
      return;
    }
    const blobs: Blob[] = [];
    for (const item of arr) {
      if (typeof item !== "string") continue;
      const blob = await dataUrlToBlob(item);
      if (blob) blobs.push(blob);
    }
    if (blobs.length) {
      await idbAppend(key, blobs);
    }
    localStorage.removeItem(key);
    notify(key);
  } catch {
    // Si algo sale mal, dejamos el localStorage como está y seguimos.
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    e.code === 22 ||
    e.code === 1014
  );
}

export type AddFilesResult = {
  added: number;
  skipped: number;
  quotaHit: boolean;
};

export function useImages(storageKey: string) {
  // Mantenemos los Blobs por separado para poder revocar URLs al limpiar.
  const blobsRef = useRef<Blob[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const refresh = useCallback(async () => {
    try {
      const rows = await idbList(storageKey);
      const newBlobs = rows.map((r) => r.blob);

      // Calculamos URLs nuevas (incrementando refcount).
      const newUrls = newBlobs.map((b) => getUrl(b));

      // Liberamos las URLs anteriores.
      for (const b of blobsRef.current) releaseUrl(b);

      blobsRef.current = newBlobs;
      setImages(newUrls);
    } catch {
      blobsRef.current = [];
      setImages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await migrateLegacy(storageKey);
      if (cancelled) return;
      await refresh();
      if (cancelled) return;
      setLoaded(true);
    })();

    const cb = () => {
      refresh();
    };
    if (!listeners.has(storageKey)) listeners.set(storageKey, new Set());
    listeners.get(storageKey)!.add(cb);

    return () => {
      cancelled = true;
      listeners.get(storageKey)?.delete(cb);
      // Liberamos las URLs que este hook estaba reteniendo.
      for (const b of blobsRef.current) releaseUrl(b);
      blobsRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const addFiles = useCallback(
    async (files: FileList | File[] | null): Promise<AddFilesResult> => {
      const result: AddFilesResult = { added: 0, skipped: 0, quotaHit: false };
      if (!files) return result;
      const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (!arr.length) {
        if (files.length) toast.error("Solo se aceptan archivos de imagen.");
        return result;
      }

      setUploading(true);
      setProgress({ done: 0, total: arr.length });

      try {
        for (let i = 0; i < arr.length; i++) {
          const file = arr[i];
          try {
            const blob = await compressImage(file);
            try {
              await idbAppend(storageKey, [blob]);
              result.added += 1;
            } catch (err) {
              if (isQuotaError(err)) {
                result.quotaHit = true;
                result.skipped = arr.length - i;
                break;
              }
              result.skipped += 1;
            }
          } catch {
            result.skipped += 1;
          } finally {
            setProgress({ done: i + 1, total: arr.length });
          }
        }

        await refresh();
        notify(storageKey);

        if (result.added > 0 && !result.quotaHit && result.skipped === 0) {
          toast.success(
            `${result.added} imagen${result.added === 1 ? "" : "es"} agregada${result.added === 1 ? "" : "s"}.`
          );
        } else if (result.quotaHit) {
          toast.warning(
            `Se agregaron ${result.added} de ${arr.length}. El almacenamiento del navegador está lleno; elimina fotos viejas para subir más.`
          );
        } else if (result.skipped > 0 && result.added > 0) {
          toast.warning(
            `${result.added} agregada${result.added === 1 ? "" : "s"}, ${result.skipped} no se pudieron procesar.`
          );
        } else if (result.added === 0 && result.skipped > 0) {
          toast.error("No se pudo procesar ninguna imagen.");
        }
      } finally {
        setUploading(false);
        setProgress({ done: 0, total: 0 });
      }

      return result;
    },
    [storageKey, refresh]
  );

  const removeAt = useCallback(
    async (i: number) => {
      try {
        await idbRemoveAt(storageKey, i);
        await refresh();
        notify(storageKey);
      } catch {
        toast.error("No se pudo eliminar la imagen.");
      }
    },
    [storageKey, refresh]
  );

  const setAll = useCallback(
    async (nextUrls: string[]) => {
      // nextUrls son object URLs ya existentes (filtrado/reordenado).
      // Mapeamos cada URL al Blob original que conserva blobsRef.
      const map = new Map<string, Blob>();
      blobsRef.current.forEach((b, idx) => {
        const u = images[idx];
        if (u) map.set(u, b);
      });
      const ordered: Blob[] = [];
      for (const u of nextUrls) {
        const b = map.get(u);
        if (b) ordered.push(b);
      }
      try {
        await idbReplaceAll(storageKey, ordered);
        await refresh();
        notify(storageKey);
      } catch {
        toast.error("No se pudo guardar el cambio.");
      }
    },
    [storageKey, images, refresh]
  );

  const clear = useCallback(async () => {
    try {
      await idbClear(storageKey);
      await refresh();
      notify(storageKey);
    } catch {}
  }, [storageKey, refresh]);

  return { images, loaded, uploading, progress, addFiles, removeAt, setAll, clear };
}
