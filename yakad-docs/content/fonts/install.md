# Install Fonts

Yakad fonts are split so installs stay small: `@yakad/fonts` is the core
(Quranic, historical and Iranian Quran fonts), and every language family
is its own `@yakad/font-<slug>` package.

## Core fonts

```bash
npm install @yakad/fonts
```

Import the ready-made `@font-face` rules once, for example in
`src/main.tsx`:

```tsx
import "@yakad/fonts/css"
```

Then apply a family:

```css
.quran {
    font-family: "Yakad Naskh", serif;
}
```

## A language family

Install only the families you need:

```bash
npm install @yakad/font-noto-sans-sc
```

```css
@import "@yakad/font-noto-sans-sc";

.text {
    font-family: "Noto Sans SC", sans-serif;
}
```

The package name is `@yakad/font-` plus the family name in kebab-case.
`fontPackageName` from `@yakad/fonts` computes it, and
`@yakad/fonts/catalog` lists every font with its license and languages.

## Next.js

```tsx
import { HafsUthmanicKufi, HafsUthmanicNaskh } from "@yakad/fonts/next"
```

| Export | Use |
| --- | --- |
| `HafsUthmanicKufi` | Kufi, weight 400 |
| `HafsUthmanicNaskh` | Naskh, weights 400 and 700 |

See the [font catalog](https://docs.yakad.natiq.net/docs/fonts/catalog) for the other fonts and their licenses.
