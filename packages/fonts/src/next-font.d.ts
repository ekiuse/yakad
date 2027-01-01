/**
 * Minimal typing for Next.js `next/font/local` so this package can
 * typecheck without depending on Next. Consumers of
 * `@yakad/fonts/next` provide Next themselves (peer dependency).
 */
declare module "next/font/local" {
    interface LocalFontSource {
        path: string;
        weight?: string;
        style?: string;
    }
    interface LocalFontOptions {
        src: string | LocalFontSource[];
        variable?: string;
        display?: string;
        weight?: string;
        style?: string;
    }
    interface NextFont {
        className: string;
        style: { fontFamily: string };
        variable: string;
    }
    export default function localFont(options: LocalFontOptions): NextFont;
}
