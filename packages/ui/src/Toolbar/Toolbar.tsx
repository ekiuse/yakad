"use client";

import {
    forwardRef,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    type ButtonHTMLAttributes,
    type FocusEvent,
    type HTMLAttributes,
    type KeyboardEvent,
    type ReactNode,
    type RefCallback,
} from "react";
import { cva } from "class-variance-authority";
import styles from "../ActionControls.module.css";

const toolbarVariants = cva(styles.toolbar, {
    variants: {
        variant: {
            // Material 3 Expressive toolbars are floating (pill) or docked
            // (full-width bar). "standard" is kept as a legacy alias for
            // the floating toolbar, and "vibrant" as a convenience alias
            // for a floating toolbar in the vibrant color scheme; use
            // `colorScheme` to combine vibrant with the docked type.
            standard: styles.floating,
            floating: styles.floating,
            docked: styles.docked,
            vibrant: [styles.floating, styles.vibrant],
        },
        colorScheme: {
            standard: null,
            vibrant: styles.vibrant,
        },
    },
    defaultVariants: {
        variant: "standard",
        colorScheme: "standard",
    },
});

export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarVariant = "standard" | "floating" | "docked" | "vibrant";
export type ToolbarColorScheme = "standard" | "vibrant";

export interface ToolbarProps extends Omit<HTMLAttributes<HTMLDivElement>, "onKeyDown"> {
    label: string;
    orientation?: ToolbarOrientation;
    variant?: ToolbarVariant;
    /** Standard (surface-container) or vibrant (primary-container). */
    colorScheme?: ToolbarColorScheme;
    onKeyDown?: HTMLAttributes<HTMLDivElement>["onKeyDown"];
}

const TOOLBAR_ITEM_SELECTOR = "[data-toolbar-item]";

// Layout effects run before paint on the client, so the roving tabindex is
// in place for the first frame. On the server they would warn and never
// run, so fall back to a plain effect there; the server markup keeps every
// item natively tabbable until hydration applies the roving tabindex.
const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

function getToolbarItems(toolbar: HTMLElement): HTMLElement[] {
    // Exclude items belonging to a nested toolbar: each toolbar owns the
    // roving tabindex of its own items only.
    return Array.from(
        toolbar.querySelectorAll<HTMLElement>(TOOLBAR_ITEM_SELECTOR),
    ).filter((item) => item.closest('[role="toolbar"]') === toolbar);
}

function isEnabledToolbarItem(item: HTMLElement): boolean {
    return !item.hasAttribute("disabled")
        && item.getAttribute("aria-disabled") !== "true";
}

/**
 * Keep exactly one enabled item in the tab order: the preferred item when
 * given, otherwise the item that currently holds the tab stop (so an
 * author-chosen initial `tabIndex={0}` is honoured), otherwise the first
 * enabled item.
 */
function syncRovingTabIndex(toolbar: HTMLElement, preferred?: HTMLElement): void {
    const items = getToolbarItems(toolbar);
    const enabled = items.filter(isEnabledToolbarItem);
    const tabStop = (preferred && enabled.includes(preferred) ? preferred : undefined)
        ?? enabled.find((item) => item.tabIndex === 0)
        ?? enabled[0];
    for (const item of items) {
        const tabIndex = item === tabStop ? 0 : -1;
        if (item.tabIndex !== tabIndex) item.tabIndex = tabIndex;
    }
}

const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(
    function Toolbar(
        {
            label,
            orientation = "horizontal",
            variant = "standard",
            colorScheme = "standard",
            className,
            children,
            onKeyDown,
            onFocus,
            ...props
        },
        ref,
    ) {
        const toolbarRef = useRef<HTMLDivElement | null>(null);
        const setToolbarRef = useCallback(
            (node: HTMLDivElement | null) => {
                toolbarRef.current = node;
                if (typeof ref === "function") {
                    const cleanup = (ref as RefCallback<HTMLDivElement>)(node);
                    if (typeof cleanup === "function") {
                        return () => {
                            toolbarRef.current = null;
                            cleanup();
                        };
                    }
                } else if (ref && typeof ref === "object") {
                    (ref as { current: HTMLDivElement | null }).current = node;
                }
                return undefined;
            },
            [ref],
        );

        // Runs after every render, and the observer covers item changes
        // that do not re-render the toolbar itself (an item enabling,
        // disabling, mounting, or unmounting from its own state), which
        // could otherwise leave the tab stop on a disabled or removed
        // item and make the whole toolbar unreachable by Tab.
        useIsomorphicLayoutEffect(() => {
            const toolbar = toolbarRef.current;
            if (!toolbar) return undefined;
            syncRovingTabIndex(toolbar);
            if (typeof MutationObserver === "undefined") return undefined;
            const observer = new MutationObserver(() => syncRovingTabIndex(toolbar));
            observer.observe(toolbar, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["disabled", "aria-disabled", "tabindex", "data-toolbar-item"],
            });
            return () => observer.disconnect();
        });

        const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
            onFocus?.(event);
            // Focusing an item (click, Tab, or programmatic focus) makes
            // it the tab stop, so returning to the toolbar lands back on
            // it. Focus on a non-item element leaves the tab stop alone.
            const target = event.target as unknown as Element | null;
            const item = target?.closest?.<HTMLElement>(TOOLBAR_ITEM_SELECTOR);
            if (item && item.closest('[role="toolbar"]') === event.currentTarget) {
                syncRovingTabIndex(event.currentTarget, item);
            }
        };

        const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

            const isRtl = orientation === "horizontal"
                && event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget).direction === "rtl";
            const previousKey = orientation === "horizontal"
                ? (isRtl ? "ArrowRight" : "ArrowLeft")
                : "ArrowUp";
            const nextKey = orientation === "horizontal"
                ? (isRtl ? "ArrowLeft" : "ArrowRight")
                : "ArrowDown";
            if (![previousKey, nextKey, "Home", "End"].includes(event.key)) return;

            // Only navigate when focus is on one of this toolbar's items.
            // Keys pressed in other focusable content inside the toolbar
            // (a text field, a link, a nested toolbar's item) keep their
            // native behaviour instead of being hijacked.
            const target = event.target as unknown as Element | null;
            const currentItem = target?.closest?.<HTMLElement>(TOOLBAR_ITEM_SELECTOR);
            if (!currentItem || currentItem.closest('[role="toolbar"]') !== event.currentTarget) return;

            const items = getToolbarItems(event.currentTarget);
            const enabled = items.filter(isEnabledToolbarItem);
            if (!enabled.length) return;

            // Resolve neighbours by DOM position so navigation also works
            // from a focusable aria-disabled item, which is not itself a
            // navigation target.
            const currentPosition = items.indexOf(currentItem);
            let nextItem: HTMLElement | undefined;
            if (event.key === "Home") {
                nextItem = enabled[0];
            } else if (event.key === "End") {
                nextItem = enabled[enabled.length - 1];
            } else if (event.key === previousKey) {
                nextItem = enabled.filter((item) => items.indexOf(item) < currentPosition).at(-1)
                    ?? enabled[enabled.length - 1];
            } else {
                nextItem = enabled.find((item) => items.indexOf(item) > currentPosition)
                    ?? enabled[0];
            }
            if (!nextItem) return;

            event.preventDefault();
            syncRovingTabIndex(event.currentTarget, nextItem);
            nextItem.focus();
        };

        return (
            <div
                {...props}
                ref={setToolbarRef}
                role="toolbar"
                aria-label={label}
                aria-orientation={orientation}
                data-slot="toolbar"
                data-color-scheme={variant === "vibrant" ? "vibrant" : colorScheme}
                data-orientation={orientation}
                onKeyDown={handleKeyDown}
                onFocus={handleFocus}
                className={toolbarVariants({ variant, colorScheme, className })}
            >
                {children}
            </div>
        );
    },
);

Toolbar.displayName = "Toolbar";

/**
 * An icon-only button has no visible text to name it, so it must carry an
 * `aria-label`; that requirement is enforced at the type level.
 */
export type ToolbarButtonProps =
    | (ButtonHTMLAttributes<HTMLButtonElement> & { iconOnly?: false })
    | (Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
        iconOnly: true;
        "aria-label": string;
    });

const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
    function ToolbarButton({ className, iconOnly = false, type = "button", ...props }, ref) {
        return (
            <button
                {...props}
                ref={ref}
                type={type}
                data-toolbar-item=""
                data-yakad-state=""
                data-icon-only={iconOnly ? "true" : "false"}
                className={[styles.toolbarButton, className].filter(Boolean).join(" ")}
            />
        );
    },
);

ToolbarButton.displayName = "ToolbarButton";

export interface ToolbarGroupProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

const ToolbarGroup = forwardRef<HTMLDivElement, ToolbarGroupProps>(
    function ToolbarGroup({ className, ...props }, ref) {
        return (
            <div
                {...props}
                ref={ref}
                role="group"
                data-slot="toolbar-group"
                className={[styles.toolbarGroup, className].filter(Boolean).join(" ")}
            />
        );
    },
);

ToolbarGroup.displayName = "ToolbarGroup";

const FloatingToolbar = forwardRef<HTMLDivElement, Omit<ToolbarProps, "variant">>(
    function FloatingToolbar(props, ref) {
        return <Toolbar {...props} ref={ref} variant="floating" />;
    },
);
FloatingToolbar.displayName = "FloatingToolbar";

const DockedToolbar = forwardRef<HTMLDivElement, Omit<ToolbarProps, "variant">>(
    function DockedToolbar(props, ref) {
        return <Toolbar {...props} ref={ref} variant="docked" />;
    },
);
DockedToolbar.displayName = "DockedToolbar";

export { Toolbar, ToolbarButton, ToolbarGroup, FloatingToolbar, DockedToolbar };
