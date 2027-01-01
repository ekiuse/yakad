# Font catalog

## Disclaimer

Yakad Fonts does not guarantee that any font is accurate or will render correctly. This is especially important for Quranic text, verses, and diacritics.

Check each font yourself before you use it.

You are responsible for following each font's license.

## Included fonts

`@yakad/fonts` is the small core package. It includes:

- Saudi Quranic fonts from the King Fahd Complex
- The Iranian Noon font
- Historical Arabic fonts such as Amiri, Qahiri, and Raqq
- The full catalog of all 132 fonts

Language families ship as separate packages, one per family
(`@yakad/font-<slug>`, for example `@yakad/font-noto-sans-sc`), so you
install only the fonts you need instead of the whole ~243 MB collection.

## Licenses

| Fonts | License | Notes |
| --- | --- | --- |
| Most language and historical fonts | SIL Open Font License 1.1 | Free for personal and commercial use |
| Raqq, Qashib | GNU AGPL v3 | Free, with AGPL terms |
| Mashq | GNU GPL | Free, with GPL terms |
| Saudi KFGQPC fonts | King Fahd Complex license | Free to use and share unchanged. Do not modify or sell the font files |

Some fonts were left out because their license could not be confirmed, or because the license does not allow this use.

The full font list, versions, and license details are in `packages/fonts/FONTS.md`.
