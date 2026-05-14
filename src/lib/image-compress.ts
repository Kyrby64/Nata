// Utilidad para comprimir imágenes en el navegador antes de guardarlas.
// Trabajamos con Blob en lugar de Data URL: ~33% menos de peso, mejor para IndexedDB,
// y permite usar URL.createObjectURL para mostrarlas sin parsear cadenas gigantes.

export type CompressOptions = {
  /** Lado más largo de la imagen final, en píxeles. */
  maxDimension?: number;
  /** Calidad JPEG/WebP entre 0 y 1. */
  quality?: number;
  /** Tipo de salida. WebP comprime mejor cuando está soportado. */
  mimeType?: "image/jpeg" | "image/webp";
};

const DEFAULTS: Required<CompressOptions> = {
  maxDimension: 1800,
  quality: 0.82,
  mimeType: "image/jpeg",
};

let webpSupport: boolean | null = null;
function supportsWebP(): boolean {
  if (webpSupport !== null) return webpSupport;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    webpSupport = c.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    webpSupport = false;
  }
  return webpSupport;
}

/**
 * Comprime una imagen y devuelve un Blob listo para almacenar.
 * Si algo falla, devuelve el File original (sin perder la foto).
 */
export async function compressImage(file: File, opts: CompressOptions = {}): Promise<Blob> {
  const merged = { ...DEFAULTS, ...opts };
  // Si no se forzó tipo, preferimos WebP cuando esté soportado.
  if (!opts.mimeType && supportsWebP()) merged.mimeType = "image/webp";

  // Formatos especiales: dejarlos pasar sin tocar.
  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }

  try {
    const bitmap = await loadBitmap(file);
    const w0 = "width" in bitmap ? bitmap.width : (bitmap as HTMLImageElement).naturalWidth;
    const h0 = "height" in bitmap ? bitmap.height : (bitmap as HTMLImageElement).naturalHeight;
    const { width, height } = scaleSize(w0, h0, merged.maxDimension);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D no disponible");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap as CanvasImageSource, 0, 0, width, height);

    if ("close" in bitmap && typeof (bitmap as ImageBitmap).close === "function") {
      (bitmap as ImageBitmap).close();
    }

    const blob = await canvasToBlob(canvas, merged.mimeType, merged.quality);
    if (!blob) throw new Error("toBlob falló");

    // Si comprimir terminó pesando más que el original (raro, pero pasa con PNG pequeños),
    // nos quedamos con el original.
    return blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

function scaleSize(w: number, h: number, max: number) {
  if (w <= max && h <= max) return { width: w, height: h };
  const ratio = w >= h ? max / w : max / h;
  return { width: Math.round(w * ratio), height: Math.round(h * ratio) };
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    } catch {
      try {
        return await createImageBitmap(file);
      } catch {
        // cae al HTMLImageElement
      }
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

/** Convierte un Data URL existente (legacy) a Blob para migración a IndexedDB. */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob | null> {
  try {
    const res = await fetch(dataUrl);
    return await res.blob();
  } catch {
    return null;
  }
}
