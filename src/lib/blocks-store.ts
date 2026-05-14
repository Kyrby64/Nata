import { useEffect, useState, useCallback } from "react";
import { idbClear } from "./idb";

export type BlockLayout = "collage" | "carousel" | "grid" | "orbit";
export type BlockTone = "cream" | "blush" | "white";

export type Block = {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  tone: BlockTone;
  layout: BlockLayout;
  aspect: string;
  storageKey: string;
  showGermanyMap?: boolean;
};

const STORE_KEY = "story-blocks-v1";

export const defaultBlocks: Block[] = [
  {
    id: "inicios",
    eyebrow: "Capítulo I",
    title: "Nuestros inicios",
    text: "El día que el universo decidió cruzarnos sin avisar. Una mirada, una conversación que no quería terminar, y de pronto, ya no había manera de imaginar la vida sin ti. Aquí empieza todo.",
    tone: "cream",
    layout: "collage",
    aspect: "aspect-[4/5]",
    storageKey: "story-inicios",
  },
  {
    id: "boda",
    eyebrow: "Capítulo II",
    title: 'El "Sí, acepto"',
    text: "El día en que te dije que sí, y que lo seguiría diciendo en cada vida posible. Vestida de luz, caminando hacia mí, hiciste que el tiempo se detuviera. Para siempre. Contigo. Sí.",
    tone: "blush",
    layout: "orbit",
    aspect: "aspect-[16/10]",
    storageKey: "story-boda",
  },
  {
    id: "misha",
    eyebrow: "Capítulo III",
    title: "Misha, nuestra integrante peluda",
    text: "Llegó pequeñita, curiosa y con un maullido que nos derretía. Desde entonces, nuestra casa tiene tres corazones latiendo. Misha no fue solo una adopción: fue la confirmación de que ya éramos familia.",
    tone: "white",
    layout: "grid",
    aspect: "aspect-square",
    storageKey: "story-misha",
  },
  {
    id: "alemania",
    eyebrow: "Capítulo IV",
    title: "Nuevos horizontes",
    text: "Hiciste las maletas con miedo y con fuego en los ojos. Te fuiste a Alemania a perseguir aquello que merecías. Verte volar tan lejos me dolió, pero verte brillar allá me hizo el hombre más orgulloso del mundo.",
    tone: "cream",
    layout: "grid",
    aspect: "aspect-[4/5]",
    storageKey: "story-alemania",
    showGermanyMap: true,
  },
  {
    id: "distancia",
    eyebrow: "Capítulo V",
    title: "Amor a distancia, amor más fuerte",
    text: "Aprendimos a amarnos entre husos horarios, videollamadas y mensajes de buenas noches que cruzaban océanos. La distancia, lejos de romper algo, nos enseñó qué tan grande es lo nuestro.",
    tone: "blush",
    layout: "collage",
    aspect: "aspect-[4/5]",
    storageKey: "story-distancia",
  },
];

function load(): Block[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return defaultBlocks;
}

const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}

export function useBlocks() {
  const [blocks, setBlocksState] = useState<Block[]>(defaultBlocks);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setBlocksState(load());
    setLoaded(true);
    const cb = () => setBlocksState(load());
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_KEY) cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const persist = useCallback((next: Block[]) => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {}
    setBlocksState(next);
    notify();
  }, []);

  const update = useCallback(
    (id: string, patch: Partial<Block>) => {
      persist(load().map((b) => (b.id === id ? { ...b, ...patch } : b)));
    },
    [persist]
  );

  const add = useCallback(() => {
    const id = `bloque-${Date.now()}`;
    const next: Block = {
      id,
      eyebrow: "Nuevo capítulo",
      title: "Título del bloque",
      text: "Escribe aquí el texto de este recuerdo.",
      tone: "cream",
      layout: "collage",
      aspect: "aspect-[4/5]",
      storageKey: `story-${id}`,
    };
    persist([...load(), next]);
  }, [persist]);

  const remove = useCallback(
    (id: string) => {
      const b = load().find((x) => x.id === id);
      if (b) {
        try {
          localStorage.removeItem(b.storageKey);
          localStorage.removeItem(`${b.storageKey}-main`);
        } catch {}
        // Borra las imágenes en IndexedDB asociadas al bloque (galería + principal).
        idbClear(b.storageKey).catch(() => {});
        idbClear(`${b.storageKey}-main`).catch(() => {});
      }
      persist(load().filter((x) => x.id !== id));
    },
    [persist]
  );

  const move = useCallback(
    (id: string, dir: -1 | 1) => {
      const list = load();
      const i = list.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      persist(next);
    },
    [persist]
  );

  const reset = useCallback(() => persist(defaultBlocks), [persist]);

  return { blocks, loaded, update, add, remove, move, reset };
}
