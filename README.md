# MOSUNUS PAINT

Professional digital drawing and painting studio inspired by ibis Paint X and Autodesk SketchBook.

**Mövsum Zülfüqarlı tərəfindən düzəldilib.**

## GitHub Pages-də Pulsuz İşə Salmaq (3 Addım)

> Qeyd: Bu layihə React + TypeScript + Vite ilə hazırlanıb, ona görə **Source: Deploy from a branch** seçildikdə açılmır. Mutləq **GitHub Actions** seçilməlidir.

1. Bu layihəni GitHub reposuna göndərin (`main` və ya `master` budağına).
2. GitHub-da reponun **Settings → Pages → Build and deployment → Source** bölməsində **GitHub Actions** seçin.
3. **Actions** bölməsinə keçin (əgər iş başlamayıbsa **Deploy to GitHub Pages → Run workflow** basın). Yaşıl ✓ işarəsi çıxdıqdan sonra saytınız pulsuz açılacaq!

> Canlı HTTPS linki [pwabuilder.com](https://www.pwabuilder.com) saytına daxil edib pulsuz Android `.apk` faylı kimi yükləyə bilərsiniz.

## Features

- High-performance multi-layer HTML5 canvas (mouse, touch, two-finger pinch zoom & pan, stylus pressure)
- 29 distinct brushes across **Pencil**, **Pen**, **Paint**, and **Special** categories (including Charcoal, Crayon, Watercolor, Oil Impasto, Dry Brush, Smoke, Cloud, and Fur & Hair) + stylus tilt sensitivity, duplicate, and `.json` import/export
- Independent **Eraser**, **Smudge**, **Text**, **Symmetry (2–16)**, **Perspective Guides**, **QuickShape** hold-to-snap, 13 vector shapes, **Fill Bucket**, and **Lasso Select**
- Complete **Layer Management** (paint, image, text, background, groups, alpha lock, clipping masks, blend modes, drag-and-drop reorder)
- Upgraded **Color** panel (HSV/RGB spectrum sliders, wheel, previous/current swatch, quick colors, HEX copy, custom palettes)
- Frame-by-frame **Animation** timeline with onion skinning, drag-and-drop reorder, and animated **GIF** export
- Local project storage via **IndexedDB** + `.mosunus`, PNG, JPG, and WEBP export
- Responsive dark UI for desktop, tablet, and mobile + installable **PWA**

## Run Locally

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run build
npm run lint
```

## Optional AI Backend

Copy `.env.example` to `.env` if you run the Express backend (`server.ts`):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

Static hosting on GitHub Pages works completely free without any API key for all drawing, brush, layer, color, animation, and export features.
