import { useEffect, useRef, useState, DragEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ImagePlus, Star, Check, Trash2, CheckSquare, Square, Loader2 } from "lucide-react";
import { useImages } from "@/lib/images-store";

type Props = {
  storageKey: string;
  mainStorageKey?: string;
  layout?: "collage" | "carousel" | "grid" | "orbit";
  placeholders?: string[];
  aspect?: string;
  editable?: boolean;
};

const variants = [
  { initial: { opacity: 0, scale: 0.92 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.05 } },
  { initial: { opacity: 0, x: 60 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -60 } },
  { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -40 } },
  { initial: { opacity: 0, scale: 1.1, filter: "blur(8px)" }, animate: { opacity: 1, scale: 1, filter: "blur(0px)" }, exit: { opacity: 0, scale: 0.95, filter: "blur(8px)" } },
];

const pick = () => variants[Math.floor(Math.random() * variants.length)];

export function ImageUploader({ storageKey, mainStorageKey, layout = "grid", placeholders = [], aspect = "aspect-[4/5]", editable = false }: Props) {
  const { images, addFiles, removeAt, setAll, uploading, progress } = useImages(storageKey);
  const main = useImages(mainStorageKey ?? `${storageKey}-main`);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const toggleSel = (i: number) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });
  const clearSel = () => setSelected(new Set());
  const selectAll = () => setSelected(new Set(images.map((_, i) => i)));
  const removeSelected = () => {
    if (!selected.size) return;
    setAll(images.filter((_, i) => !selected.has(i)));
    clearSel();
  };
  const keepOnlySelected = () => {
    if (!selected.size) return;
    setAll(images.filter((_, i) => selected.has(i)));
    clearSel();
  };
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [carouselVar, setCarouselVar] = useState(pick());
  const [dragOver, setDragOver] = useState(false);
  const [dragMain, setDragMain] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mainInputRef = useRef<HTMLInputElement>(null);

  const isOrbit = layout === "carousel" || layout === "orbit";
  const mainImage = main.images[0];
  // For orbit: center = manual main if set, else first gallery image. Orbiters = remaining gallery.
  const orbiters = mainImage ? images : images.slice(1);
  const centerImage = mainImage ?? images[0];
  const display = images.length ? images : placeholders;

  useEffect(() => {
    if (layout !== "carousel" || display.length < 2) return;
    const t = setInterval(() => {
      setCarouselVar(pick());
      setCarouselIdx((i) => (i + 1) % display.length);
    }, 4000);
    return () => clearInterval(t);
  }, [layout, display.length]);

  useEffect(() => {
    if (carouselIdx >= display.length) setCarouselIdx(0);
  }, [display.length, carouselIdx]);

  const handleFiles = (files: FileList | File[] | null) => addFiles(files);
  const handleMainFile = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    main.clear();
    await main.addFiles([files[0]]);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };
  const onDropMain = (e: DragEvent) => {
    e.preventDefault();
    setDragMain(false);
    handleMainFile(e.dataTransfer.files);
  };

  const UploadZone = (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!uploading) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      onClick={() => !uploading && inputRef.current?.click()}
      aria-disabled={uploading}
      className={`group flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
        uploading
          ? "cursor-wait border-rose/50 bg-rose/5"
          : dragOver
          ? "cursor-pointer border-rose bg-rose/10"
          : "cursor-pointer border-border bg-card/50 hover:border-rose hover:bg-card/80"
      }`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background shadow-soft">
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin text-rose" />
        ) : (
          <ImagePlus className="h-5 w-5 text-rose" />
        )}
      </div>
      {uploading ? (
        <>
          <p className="font-serif text-base italic text-foreground">
            Procesando {progress.done} de {progress.total}…
          </p>
          <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-rose transition-all"
              style={{
                width: progress.total
                  ? `${Math.round((progress.done / progress.total) * 100)}%`
                  : "0%",
              }}
            />
          </div>
        </>
      ) : (
        <>
          <p className="font-serif text-base italic text-foreground">
            {isOrbit ? "Arrastra las fotos que orbitarán" : "Arrastra tus fotos aquí"}
          </p>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            o haz clic para seleccionar varias
          </p>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={uploading}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          // Resetea el input para permitir re-seleccionar el mismo archivo.
          e.target.value = "";
        }}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );

  const MainZone = (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-rose">
        <Star className="h-3.5 w-3.5" /> Imagen principal (centro)
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {mainImage && (
          <div className="group relative h-28 w-28 overflow-hidden rounded-full ring-4 ring-card shadow-elegant">
                <img
                  src={mainImage}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
            <button
              onClick={() => main.clear()}
              className="absolute right-1 top-1 rounded-full bg-background/80 p-1 opacity-0 backdrop-blur transition group-hover:opacity-100"
              aria-label="Quitar imagen principal"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragMain(true);
          }}
          onDragLeave={() => setDragMain(false)}
          onDrop={onDropMain}
          onClick={() => mainInputRef.current?.click()}
          className={`flex flex-1 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
            dragMain ? "border-rose bg-rose/10" : "border-border bg-card/50 hover:border-rose"
          }`}
        >
          <ImagePlus className="h-4 w-4 text-rose" />
          <span className="font-serif text-sm italic">
            {mainImage ? "Reemplazar imagen principal" : "Subir imagen principal"}
          </span>
          <input
            ref={mainInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleMainFile(e.target.files);
              e.target.value = "";
            }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      </div>
    </div>
  );

  if (isOrbit) {
    const center = centerImage;
    // Mostramos hasta 16 en órbita; por encima quedan ocultas en la animación
    // pero siguen guardadas y editables en la grilla inferior.
    const ORBIT_MAX = 16;
    const orbitCount = Math.min(orbiters.length, ORBIT_MAX);
    const orbitItems = orbiters.slice(0, orbitCount);
    const hiddenInOrbit = Math.max(0, orbiters.length - orbitCount);

    return (
      <div className="space-y-8">
        <div className="relative mx-auto flex aspect-square w-full max-w-[640px] items-center justify-center">
          {orbitItems.length > 0 && (
            <motion.div
              className="absolute inset-6 rounded-full border border-dashed border-rose/30"
              animate={{ rotate: 360 }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            />
          )}

          <div className="relative z-10 h-[55%] w-[55%] overflow-hidden rounded-full bg-muted shadow-elegant ring-4 ring-card">
            <AnimatePresence mode="wait">
              {center ? (
                <motion.img
                  key={(center || "").slice(0, 30)}
                  src={center}
                  alt=""
                  initial={carouselVar.initial}
                  animate={carouselVar.animate}
                  exit={carouselVar.exit}
                  transition={{ duration: 1, ease: "easeInOut" }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center px-6 text-center text-muted-foreground">
                  <p className="font-serif text-xl italic">Tus recuerdos aquí</p>
                </div>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            className="pointer-events-none absolute inset-0"
            animate={{ rotate: hoverIdx === null ? 360 : 0 }}
            transition={{
              duration: 40,
              repeat: hoverIdx === null ? Infinity : 0,
              ease: "linear",
            }}
          >
            {orbitItems.map((src, idx) => {
              const angle = (idx / orbitCount) * Math.PI * 2 - Math.PI / 2;
              const radius = 44;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              const isHover = hoverIdx === idx;
              return (
                <motion.div
                  key={src.slice(0, 30) + idx}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{
                    opacity: 1,
                    scale: isHover ? 1.6 : 1,
                    y: [0, -6, 0],
                  }}
                  transition={{
                    opacity: { duration: 0.6 },
                    scale: { type: "spring", stiffness: 180, damping: 18 },
                    y: {
                      duration: 4 + (idx % 3),
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: idx * 0.2,
                    },
                  }}
                  style={{
                    position: "absolute",
                    left: `calc(50% + ${x}%)`,
                    top: `calc(50% + ${y}%)`,
                    translateX: "-50%",
                    translateY: "-50%",
                    zIndex: isHover ? 20 : 5,
                  }}
                  className="pointer-events-auto h-20 w-20 overflow-hidden rounded-full bg-muted shadow-soft ring-2 ring-card md:h-24 md:w-24"
                >
                  <motion.div
                    className="h-full w-full"
                    animate={{ rotate: hoverIdx === null ? -360 : 0 }}
                    transition={{
                      duration: 40,
                      repeat: hoverIdx === null ? Infinity : 0,
                      ease: "linear",
                    }}
                  >
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {orbitItems.length > 0 && (
          <p className="text-center text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Pasa el mouse sobre cada recuerdo para verlo en grande
            {hiddenInOrbit > 0 && (
              <span className="ml-1 normal-case tracking-normal">
                · {hiddenInOrbit} foto{hiddenInOrbit === 1 ? "" : "s"} más en la galería
              </span>
            )}
          </p>
        )}

        {editable && (
          <div className="space-y-6">
            {MainZone}
            {UploadZone}
            {images.length > 0 && (
              <div className="space-y-3">
                <SelectionBar
                  total={images.length}
                  selected={selected}
                  onSelectAll={selectAll}
                  onClear={clearSel}
                  onRemoveSelected={removeSelected}
                  onKeepOnlySelected={keepOnlySelected}
                />
                <div className="grid grid-cols-4 gap-2 md:grid-cols-6 lg:grid-cols-8">
                  {images.map((src, i) => {
                    const isSel = selected.has(i);
                    return (
                      <div
                        key={src.slice(0, 30) + i}
                        onClick={() => toggleSel(i)}
                        className={`group relative aspect-square cursor-pointer overflow-hidden rounded-md bg-muted ring-2 transition ${
                          isSel ? "ring-rose" : "ring-transparent hover:ring-rose/40"
                        }`}
                      >
                        <img
                          src={src}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                        <span
                          className={`absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-md border bg-background/90 backdrop-blur ${
                            isSel ? "border-rose text-rose" : "border-border text-muted-foreground"
                          }`}
                        >
                          {isSel ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeAt(i);
                          }}
                          className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow-soft backdrop-blur transition hover:bg-rose hover:text-background"
                          aria-label="Eliminar"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const gridCls =
    layout === "collage"
      ? "grid grid-cols-2 gap-3 md:grid-cols-3 [&>*:nth-child(3n+1)]:translate-y-4 [&>*:nth-child(3n+2)]:-translate-y-2"
      : "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4";

  return (
    <div className="space-y-6">
      {display.length === 0 ? null : (
        <div className={gridCls}>
          {display.map((src, i) => {
            const v = variants[i % variants.length];
            const isReal = images.length > 0 && i < images.length;
            const isSel = isReal && selected.has(i);
            return (
              <motion.div
                key={src.slice(0, 30) + i}
                initial={v.initial}
                whileInView={v.animate}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.8, delay: (i % 6) * 0.08, ease: "easeOut" }}
                onClick={() => editable && isReal && toggleSel(i)}
                className={`group relative overflow-hidden rounded-xl bg-muted shadow-soft ${aspect} ${
                  editable && isReal ? "cursor-pointer ring-2 transition " + (isSel ? "ring-rose" : "ring-transparent hover:ring-rose/40") : ""
                }`}
              >
                <img
                  src={src}
                  alt=""
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                {editable && isReal && (
                  <>
                    <span
                      className={`absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border bg-background/90 backdrop-blur ${
                        isSel ? "border-rose text-rose" : "border-border text-muted-foreground"
                      }`}
                    >
                      {isSel ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeAt(i);
                      }}
                      className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 shadow-soft backdrop-blur transition hover:bg-rose hover:text-background"
                      aria-label="Eliminar"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
      {editable && images.length > 0 && (
        <SelectionBar
          total={images.length}
          selected={selected}
          onSelectAll={selectAll}
          onClear={clearSel}
          onRemoveSelected={removeSelected}
          onKeepOnlySelected={keepOnlySelected}
        />
      )}
      {editable && UploadZone}
    </div>
  );
}

type SelectionBarProps = {
  total: number;
  selected: Set<number>;
  onSelectAll: () => void;
  onClear: () => void;
  onRemoveSelected: () => void;
  onKeepOnlySelected: () => void;
};

function SelectionBar({ total, selected, onSelectAll, onClear, onRemoveSelected, onKeepOnlySelected }: SelectionBarProps) {
  const count = selected.size;
  const allSelected = count === total && total > 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-4 py-2.5 text-sm">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={allSelected ? onClear : onSelectAll}
          className="flex items-center gap-2 text-foreground hover:text-rose"
        >
          {allSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
          <span>{allSelected ? "Quitar selección" : "Seleccionar todas"}</span>
        </button>
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {count} de {total} seleccionadas
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!count}
          onClick={onKeepOnlySelected}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium transition hover:border-rose hover:text-rose disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" /> Conservar solo seleccionadas
        </button>
        <button
          type="button"
          disabled={!count}
          onClick={onRemoveSelected}
          className="inline-flex items-center gap-1.5 rounded-md bg-rose px-3 py-1.5 text-xs font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" /> Eliminar seleccionadas
        </button>
      </div>
    </div>
  );
}
