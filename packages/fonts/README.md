# @yakad/fonts

Yakad fonts, split the Fontsource way so npm installs stay small:

- **`@yakad/fonts`** (this package) — the core: Quranic, historical and
  Iranian Quran fonts, the full catalog, and ready-made `@font-face` CSS.
  A few MB.
- **`@yakad/font-<slug>`** — one package per language family
  (e.g. `@yakad/font-noto-sans-sc`, `@yakad/font-cairo`). Install only the
  families you need; the full collection is ~243 MB and is never
  downloaded as one tarball.

## Install the core

```bash
npm install @yakad/fonts
```

```ts
import "@yakad/fonts/css"; // registers core @font-face rules
```

```css
.quran {
    font-family: "Yakad Naskh", serif;
}
```

The catalog (all 132 fonts, licenses, language coverage) is available
without any font files:

```ts
import catalog from "@yakad/fonts/catalog";
import { fontPackageName } from "@yakad/fonts";

fontPackageName("Noto Sans SC"); // "@yakad/font-noto-sans-sc"
```

## Install a language family

```bash
npm install @yakad/font-noto-sans-sc
```

```css
@import "@yakad/font-noto-sans-sc";

.text {
    font-family: "Noto Sans SC", sans-serif;
}
```

Each family package ships its font file, `@font-face` CSS,
`metadata.json`, and the font's original license file.

## Next.js

```tsx
import { HafsUthmanicKufi, HafsUthmanicNaskh } from "@yakad/fonts/next";
```

`next` is an optional peer dependency; non-Next consumers never install it.

## Licenses

Every font keeps its original license (OFL-1.1, KFGQPC EULA, GPL, AGPL).
See [FONTS.md](./FONTS.md) and each package's license file. Yakad does
not relicense the fonts.

## Maintainers: generating and publishing

Family packages are generated from `catalog.json` — adding a font is one
catalog entry plus regeneration:

```bash
npm run generate        # writes generated/<slug>/ packages (gitignored)
npm run publish:all     # dry-run: prints every tarball size
node scripts/publish.mjs --publish   # publish core, then families
```

Follow-up for web delivery of CJK families: unicode-range subsetting
(Google Fonts style) so browsers download only the glyphs a page uses.
