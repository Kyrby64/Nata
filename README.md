# Nuestra Historia — Sitio personal con editor de bloques

Sitio web construido con **TanStack Start + React 19 + Tailwind v4** y desplegado en **Cloudflare Workers** a través de **Lovable**. Incluye un editor `/admin` que te permite crear capítulos, subir fotos masivamente y publicar todo desde el navegador.

---

## Tabla de contenidos

- [Stack](#stack)
- [Cómo funciona el almacenamiento de imágenes](#cómo-funciona-el-almacenamiento-de-imágenes)
- [Desarrollo local](#desarrollo-local)
- [Subirlo a Lovable y dejarlo en línea](#subirlo-a-lovable-y-dejarlo-en-línea)
  - [Opción A — Importar este proyecto a Lovable](#opción-a--importar-este-proyecto-a-lovable)
  - [Opción B — Sincronizar con GitHub](#opción-b--sincronizar-con-github)
  - [Publicar (Deploy)](#publicar-deploy)
  - [Dominio personalizado](#dominio-personalizado)
- [Operación del sitio](#operación-del-sitio)
- [Solución de problemas](#solución-de-problemas)

---

## Stack

| Pieza | Versión / herramienta |
| --- | --- |
| Framework | TanStack Start (SSR sobre Vite) |
| UI | React 19 + Tailwind v4 + shadcn/ui |
| Animaciones | Framer Motion |
| Almacenamiento de fotos | IndexedDB (con migración automática desde localStorage) |
| Compresión | Canvas API (WebP/JPEG) |
| Hosting | Cloudflare Workers (vía `@cloudflare/vite-plugin`) |
| Plataforma | Lovable |

## Cómo funciona el almacenamiento de imágenes

Las fotos viven **en el navegador del usuario que edita** (no en un servidor). Esto mantiene el proyecto gratis y privado, pero implica algunas cosas:

- Se guardan en **IndexedDB** como `Blob`. Cuota típica: cientos de MB (vs. 5 MB de `localStorage`).
- Antes de guardarse, cada imagen se redimensiona a 1800 px y se convierte a **WebP** (o JPEG si el navegador no soporta WebP) con calidad 0.82.
- Si la cuota se llena, el sitio avisa por toast cuántas se guardaron y cuántas se omitieron.
- Las imágenes que estaban guardadas en el formato anterior (`localStorage` con base64) se **migran automáticamente** la primera vez que cargas el sitio.
- Para sincronizar las fotos entre dispositivos necesitarías un backend (R2, S3, Supabase, etc.). Si te interesa, hay nota al final.

## Desarrollo local

Requisitos: Node 20+ y `bun` o `npm`.

```bash
# Instalar dependencias
bun install        # o: npm install

# Levantar el servidor de desarrollo
bun run dev        # o: npm run dev
```

Abre http://localhost:5173. La ruta `/admin` es el panel de edición.

Otros scripts:

```bash
bun run build      # build de producción
bun run preview    # sirve el build
bun run lint       # ESLint
bun run format     # Prettier
```

---

## Subirlo a Lovable y dejarlo en línea

Lovable maneja Cloudflare Workers por debajo, así que no necesitas tocar `wrangler` directamente. Tienes dos rutas para subir el proyecto.

### Opción A — Importar este proyecto a Lovable

Esta es la más rápida si tu código aún no está en GitHub.

1. **Comprime el proyecto** (excluyendo `node_modules`, `.lovable`, `dist`):
   - En Windows: clic derecho sobre la carpeta → *Enviar a → Carpeta comprimida (zip)*. Luego abre el zip y borra `node_modules` si está incluido.
   - O desde terminal:
     ```bash
     # PowerShell
     Compress-Archive -Path * -DestinationPath nuestra-historia.zip -Force `
       -CompressionLevel Optimal
     ```
2. Entra a [lovable.dev](https://lovable.dev) e inicia sesión.
3. **New Project → Import** (o el botón equivalente en tu panel).
4. Sube el `.zip` o pega los archivos. Lovable detectará el template `tanstack_start_ts` por el archivo `.lovable/project.json`.
5. Espera a que termine la instalación de dependencias. Cuando el preview esté listo, el sitio ya corre en una URL `*.lovable.app`.

> El archivo `.lovable/project.json` ya está incluido. **No lo borres**: indica a Lovable qué template usar.

### Opción B — Sincronizar con GitHub

Recomendada si quieres versionar y desplegar automáticamente en cada `git push`.

1. **Crea un repo en GitHub** (privado o público):
   ```bash
   git init
   git add .
   git commit -m "Subida inicial"
   git branch -M main
   git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
   git push -u origin main
   ```
2. En Lovable, abre tu proyecto → **Settings → GitHub → Connect**.
3. Selecciona el repo. Cada commit a `main` disparará un nuevo build/preview.

### Publicar (Deploy)

Una vez que el preview corra correctamente:

1. Dentro del proyecto en Lovable, abre el menú **Publish** (arriba a la derecha).
2. Pulsa **Deploy** / **Publish**. Lovable construye con `vite build` y publica en Cloudflare Workers.
3. Te entrega una URL pública del estilo `https://nombre-del-proyecto.lovable.app`.

> El primer deploy puede tardar 1–3 minutos. Los siguientes son más rápidos.

### Dominio personalizado

Si quieres un dominio propio (por ejemplo `nuestrahistoria.com`):

1. En Lovable: **Settings → Domains → Add domain**.
2. Sigue las instrucciones para agregar los registros DNS (`CNAME` o `A`) en tu proveedor (GoDaddy, Namecheap, Cloudflare DNS, etc.).
3. Espera a que el certificado SSL se emita (normalmente unos minutos).

---

## Operación del sitio

### Editar el contenido

1. Entra a `/admin` en tu dominio.
2. Cada bloque tiene:
   - **Eyebrow** (capítulo)
   - **Título** y **Texto**
   - **Tono** (cream / blush / white)
   - **Diseño** (collage / carousel / grid / orbit)
   - **Proporción** (4:5, 1:1, 16:10, 3:4, 16:9)
   - **Mapa decorativo** Casa → Alemania (opcional)
3. **Subir fotos**: arrastra varias a la zona o haz clic para seleccionar. Verás una barra de progreso mientras se comprimen y guardan.
4. **Selección masiva**: clic en cada foto para marcarla; luego "Conservar solo seleccionadas" o "Eliminar seleccionadas".
5. **Reordenar bloques**: flechas arriba/abajo en cada tarjeta.
6. **Restaurar**: botón "Restaurar" arriba devuelve los textos originales (no borra fotos).

### Limitaciones a tener en cuenta

- Las fotos están en el navegador. Si limpias datos del sitio o cambias de dispositivo, no se ven. Para mantener una versión "oficial":
  - Usa siempre el mismo navegador/dispositivo para editar.
  - O migra las fotos a un servicio externo (ver más abajo).
- En modo incógnito el navegador puede no persistir IndexedDB.

### Migrar a un backend (opcional)

Cuando quieras que las fotos se vean en cualquier dispositivo, las dos opciones más simples son:

- **Cloudflare R2** (mismo proveedor que Workers; free tier generoso).
- **Supabase Storage** (más fácil si quieres también auth de admin).

El reemplazo se haría en `src/lib/images-store.ts` y `src/lib/idb.ts`. Avísame si quieres que lo implemente.

---

## Solución de problemas

**No me deja agregar muchas imágenes.**
Pasaba en la versión vieja por el límite de `localStorage` (~5 MB). Ahora se usa IndexedDB y compresión. Si aun así ves un toast amarillo de "almacenamiento del navegador lleno", elimina fotos viejas en `/admin` o súbelas en lotes más pequeños.

**Las fotos que tenía antes desaparecieron.**
La primera vez que abras la nueva versión se migran automáticamente a IndexedDB y se borra el viejo `localStorage`. Si tenías la pestaña abierta cuando se desplegó la nueva versión, recárgala.

**El deploy en Lovable falla por "duplicate plugins".**
No edites `vite.config.ts` para agregar `tanstackStart`, `viteReact`, `tailwindcss` o `cloudflare` manualmente: el preset de Lovable ya los incluye.

**Quiero que solo yo pueda entrar a `/admin`.**
Hoy `/admin` es público pero los datos viven solo en tu navegador. Si lo quieres bloqueado con contraseña, se puede agregar un middleware en `src/server.ts` con HTTP Basic Auth o un token. Avísame.

**Build local funciona pero Lovable se queda colgado.**
Verifica que `.lovable/project.json` esté presente y que `package.json` siga teniendo `@lovable.dev/vite-tanstack-config` como dependencia.

---

Hecho con cariño 🤍
