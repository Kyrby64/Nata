import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUp, ArrowDown, Plus, Trash2, RotateCcw, Eye, Check } from "lucide-react";
import { useBlocks, type BlockLayout, type BlockTone } from "@/lib/blocks-store";
import { ImageUploader } from "@/components/ImageUploader";

export const Route = createFileRoute("/admin")({
  component: AdminPanel,
});

const layouts: BlockLayout[] = ["collage", "carousel", "grid", "orbit"];
const tones: BlockTone[] = ["cream", "blush", "white"];
const aspects = [
  { v: "aspect-[4/5]", l: "Retrato 4:5" },
  { v: "aspect-square", l: "Cuadrado 1:1" },
  { v: "aspect-[16/10]", l: "Panorámico 16:10" },
  { v: "aspect-[3/4]", l: "Retrato 3:4" },
  { v: "aspect-video", l: "Video 16:9" },
];

function AdminPanel() {
  const { blocks, loaded, update, add, remove, move, reset } = useBlocks();

  if (!loaded) return null;

  return (
    <div className="min-h-screen bg-background px-4 py-10 md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-rose">Panel privado</p>
            <h1 className="mt-2 text-4xl md:text-5xl">Editor de la historia</h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 text-rose" />
              Tus cambios se guardan automáticamente en este dispositivo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm transition hover:bg-muted"
            >
              <Eye className="h-4 w-4" /> Ver sitio
            </Link>
            <button
              onClick={() => {
                if (confirm("¿Restaurar los bloques originales? Las fotos no se borran.")) reset();
              }}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm transition hover:bg-muted"
            >
              <RotateCcw className="h-4 w-4" /> Restaurar
            </button>
          </div>
        </header>

        <div className="space-y-8">
          {blocks.map((b, i) => (
            <article
              key={b.id}
              className="rounded-2xl border border-border bg-card p-6 shadow-soft md:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose/15 text-xs font-semibold text-rose">
                    {i + 1}
                  </span>
                  <h2 className="font-serif text-xl italic">{b.title || "Sin título"}</h2>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => move(b.id, -1)}
                    disabled={i === 0}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border transition hover:bg-muted disabled:opacity-30"
                    aria-label="Mover arriba"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => move(b.id, 1)}
                    disabled={i === blocks.length - 1}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border transition hover:bg-muted disabled:opacity-30"
                    aria-label="Mover abajo"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`¿Eliminar el bloque "${b.title}"? Sus fotos también se borrarán.`)) remove(b.id);
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-rose transition hover:bg-rose/10"
                    aria-label="Eliminar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Eyebrow (capítulo)">
                  <input
                    value={b.eyebrow}
                    onChange={(e) => update(b.id, { eyebrow: e.target.value })}
                    className="input"
                  />
                </Field>
                <Field label="Título">
                  <input
                    value={b.title}
                    onChange={(e) => update(b.id, { title: e.target.value })}
                    className="input"
                  />
                </Field>
                <Field label="Texto" full>
                  <textarea
                    value={b.text}
                    onChange={(e) => update(b.id, { text: e.target.value })}
                    rows={4}
                    className="input resize-y"
                  />
                </Field>
                <Field label="Tono de fondo">
                  <select
                    value={b.tone}
                    onChange={(e) => update(b.id, { tone: e.target.value as BlockTone })}
                    className="input"
                  >
                    {tones.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Diseño de imágenes">
                  <select
                    value={b.layout}
                    onChange={(e) => update(b.id, { layout: e.target.value as BlockLayout })}
                    className="input"
                  >
                    {layouts.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Proporción">
                  <select
                    value={b.aspect}
                    onChange={(e) => update(b.id, { aspect: e.target.value })}
                    className="input"
                  >
                    {aspects.map((a) => (
                      <option key={a.v} value={a.v}>{a.l}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Mostrar mapa Casa → Alemania">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!b.showGermanyMap}
                      onChange={(e) => update(b.id, { showGermanyMap: e.target.checked })}
                    />
                    Activar mapa decorativo
                  </label>
                </Field>
              </div>

              <div className="mt-6 border-t border-border pt-6">
                <p className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">
                  {b.layout === "orbit" || b.layout === "carousel"
                    ? "Imagen principal y fotos que orbitarán"
                    : "Galería del bloque"}
                </p>
                <div className={`rounded-xl p-4 ${b.tone === "blush" ? "bg-gradient-blush" : b.tone === "white" ? "bg-card" : "bg-gradient-cream"}`}>
                  <ImageUploader
                    storageKey={b.storageKey}
                    layout={b.layout}
                    aspect={b.aspect}
                    editable
                  />
                </div>
              </div>
            </article>
          ))}
        </div>

        <button
          onClick={add}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-card/50 py-6 text-sm uppercase tracking-[0.3em] text-muted-foreground transition hover:border-rose hover:text-rose"
        >
          <Plus className="h-4 w-4" /> Agregar nuevo bloque
        </button>

        <Link
          to="/"
          className="mt-10 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Volver al sitio
        </Link>
      </div>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? "md:col-span-2" : ""}`}>
      <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
