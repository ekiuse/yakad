/**
 * YAKAD overlay component tokens.
 * These are implementation tokens layered on Material 3 system color,
 * shape, elevation, typography, and motion roles.
 */
export const overlayTokens = {
    scrim: {
        opacity: 0.32,
    },
    dialog: {
        // M3 dialog width is dynamic: fit content between 280px and 560px.
        width: "fit-content",
        minWidth: "280px",
        maxWidth: "560px",
        maxBlockSize: "min(52rem, 88dvh, calc(100dvh - 2rem))",
        padding: "var(--yakad-spacing-extra-large, 1.5rem)",
        shape: "var(--md-sys-shape-corner-extra-large, 1.75rem)",
        surface: "var(--md-sys-color-surface-container-high, var(--md-sys-color-surface))",
        elevation: "var(--md-sys-elevation-level3, 0 6px 16px rgb(0 0 0 / 16%))",
    },
    popover: {
        minWidth: "12rem",
        maxWidth: "min(24rem, calc(100vw - 1rem))",
        maxBlockSize: "28rem",
        padding: "var(--yakad-spacing-small, 0.5rem)",
        shape: "var(--md-sys-shape-corner-large, 1rem)",
        surface: "var(--md-sys-color-surface-container, var(--md-sys-color-surface))",
        elevation: "var(--md-sys-elevation-level2, 0 3px 8px rgb(0 0 0 / 14%))",
    },
    menu: {
        minWidth: "13rem",
        // M3 Expressive grouped menu: 2px padding/gap, 48px items.
        padding: "2px",
        gap: "2px",
        itemHeight: "48px",
    },
    tooltip: {
        maxWidth: "min(20rem, calc(100vw - 1rem))",
        paddingBlock: "var(--yakad-spacing-small, 0.5rem)",
        paddingInline: "var(--yakad-spacing-medium, 0.75rem)",
        shape: "var(--md-sys-shape-corner-small, 0.5rem)",
        surface: "var(--md-sys-color-inverse-surface)",
        contentColor: "var(--md-sys-color-inverse-on-surface)",
        elevation: "var(--md-sys-elevation-level2, 0 3px 8px rgb(0 0 0 / 14%))",
    },
    bottomSheet: {
        maxWidth: "40rem",
        maxBlockSize: "88dvh",
        paddingInline: "var(--yakad-spacing-extra-large, 1.5rem)",
        shape: "var(--md-sys-shape-corner-extra-large, 1.75rem)",
        surface: "var(--md-sys-color-surface-container-low, var(--md-sys-color-surface))",
        // M3 modal bottom sheet elevation is level 1.
        elevation: "var(--md-sys-elevation-level1, 0 1px 3px rgb(0 0 0 / 12%))",
    },
} as const;

export type OverlayTokens = typeof overlayTokens;
