/**
 * @yakad/fonts — core font package.
 *
 * The core package ships the Quranic, historical and Iranian Quran
 * fonts plus the full catalog. Language families live in their own
 * generated packages (`@yakad/font-<slug>`), so installing the core
 * never downloads hundreds of megabytes of CJK fonts.
 *
 * Usage:
 *   import "@yakad/fonts/css";            // core @font-face rules
 *   import catalog from "@yakad/fonts/catalog";
 *   import { fontPackageName } from "@yakad/fonts";
 *   fontPackageName("Noto Sans SC");      // "@yakad/font-noto-sans-sc"
 *
 * Next.js localFont exports live at "@yakad/fonts/next".
 */

export interface YakadFontCatalogEntry {
    id: string;
    family: string;
    fullName?: string;
    file: string;
    licenseFile: string;
    version: string;
    licenseType: string;
    licenseReference: string;
    licenseUrl?: string;
    commercialUse: boolean;
    redistribution: boolean;
    modification: boolean;
    source?: string;
    supportedLanguages: string[];
    category: "saudi-quran" | "historical" | "iranian-quran" | "language";
    copyright?: string;
    designer?: string;
}

/** npm package that ships a language family, e.g. `@yakad/font-noto-sans-sc`. */
export function fontPackageName(family: string): string {
    const slug = family
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return `@yakad/font-${slug}`;
}
