/**
 * YAKAD form and selection component tokens.
 * Values intentionally reference Material 3 system roles so that generated
 * component variables remain independent from individual primitives.
 */
export const formTokens = {
    switch: {
        track: {
            selectedColor: "var(--md-sys-color-primary)",
            unselectedColor: "var(--md-sys-color-surface-container-highest)",
            disabledColor: "var(--md-sys-color-on-surface)",
        },
        thumb: {
            selectedColor: "var(--md-sys-color-on-primary)",
            unselectedColor: "var(--md-sys-color-outline)",
            disabledColor: "var(--md-sys-color-on-surface)",
            // Handle grows to 28px while pressed.
            pressedSize: "28px",
        },
        // Visible outline around the unselected track.
        outlineColor: "var(--md-sys-color-outline)",
        // Check (selected) / close (unselected) icon inside the handle.
        icon: {
            selectedColor: "var(--md-sys-color-on-primary-container)",
            unselectedColor: "var(--md-sys-color-surface-container-highest)",
            size: "16px",
        },
        shape: "var(--md-sys-shape-corner-full, 999px)",
    },
    slider: {
        activeTrackColor: "var(--md-sys-color-primary)",
        inactiveTrackColor: "var(--md-sys-color-secondary-container)",
        handleColor: "var(--md-sys-color-primary)",
        // Expressive defaults are the medium size (40px track, 52px tall
        // handle); xs/sm/lg/xl scale from these in the stylesheet.
        trackHeight: "40px",
        handleSize: "52px",
        handleWidth: "4px",
        pressedHandleWidth: "2px",
        stopIndicatorSize: "4px",
        stopIndicatorActiveColor: "var(--md-sys-color-on-primary)",
        stopIndicatorInactiveColor: "var(--md-sys-color-on-secondary-container)",
        valueIndicatorColor: "var(--md-sys-color-inverse-surface)",
        valueIndicatorContentColor: "var(--md-sys-color-inverse-on-surface)",
    },
    chip: {
        containerColor: "var(--md-sys-color-surface)",
        selectedContainerColor: "var(--md-sys-color-secondary-container)",
        contentColor: "var(--md-sys-color-on-surface-variant)",
        selectedContentColor: "var(--md-sys-color-on-secondary-container)",
        outlineColor: "var(--md-sys-color-outline)",
        shape: "var(--md-sys-shape-corner-small, 8px)",
    },
    select: {
        containerColor: "var(--md-sys-color-surface-container)",
        contentColor: "var(--md-sys-color-on-surface)",
        outlineColor: "var(--md-sys-color-outline)",
        shape: "var(--md-sys-shape-corner-extra-small, 4px)",
        menuElevation: "var(--md-sys-elevation-level2, 0 3px 8px rgb(0 0 0 / 14%))",
    },
    searchBar: {
        containerColor: "var(--md-sys-color-surface-container-high)",
        contentColor: "var(--md-sys-color-on-surface)",
        placeholderColor: "var(--md-sys-color-on-surface-variant)",
        shape: "var(--md-sys-shape-corner-full, 999px)",
        height: "56px",
    },
    textArea: {
        containerColor: "var(--md-sys-color-surface-container-highest)",
        contentColor: "var(--md-sys-color-on-surface)",
        outlineColor: "var(--md-sys-color-outline)",
        shape: "var(--md-sys-shape-corner-extra-small, 4px)",
    },
    datePicker: {
        containerColor: "var(--md-sys-color-surface-container-high)",
        surfaceColor: "var(--md-sys-color-surface-container-high)",
        selectedColor: "var(--md-sys-color-primary)",
        selectedContentColor: "var(--md-sys-color-on-primary)",
        shape: "var(--md-sys-shape-corner-extra-large, 28px)",
    },
    timePicker: {
        containerColor: "var(--md-sys-color-surface-container-high)",
        selectedColor: "var(--md-sys-color-primary-container)",
        selectedContentColor: "var(--md-sys-color-on-primary-container)",
        shape: "var(--md-sys-shape-corner-extra-large, 28px)",
    },
} as const;

export type FormTokens = typeof formTokens;
