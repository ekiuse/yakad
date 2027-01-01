"use client";

import {
    forwardRef,
    useCallback,
    useEffect,
    useRef,
    useState,
    type ComponentPropsWithoutRef,
    type CSSProperties,
    type ReactNode,
} from "react";
import { NavigationBar, NavigationBarList } from "../../Navigation/Navigation";
import styles from "./NavigationRail.module.css";

export type NavigationRailVariant = "standard" | "modal";

/** M3 Expressive expanded-rail width bounds (dp). */
export const NAVIGATION_RAIL_EXPANDED_MIN_WIDTH = 220;
export const NAVIGATION_RAIL_EXPANDED_MAX_WIDTH = 360;
export const NAVIGATION_RAIL_EXPANDED_DEFAULT_WIDTH = 256;
/** M3 Expressive collapsed-rail width (dp). */
export const NAVIGATION_RAIL_COLLAPSED_WIDTH = 96;

export interface NavigationRailProps extends Omit<ComponentPropsWithoutRef<"aside">, "children"> {
    /** Accessible name for the navigation landmark. */
    label: string;
    /** Optional content above the destinations, commonly a FAB or brand mark. */
    header?: ReactNode;
    /** Optional content below the destinations. */
    footer?: ReactNode;
    /** NavigationBarItem elements. */
    children: ReactNode;
    /**
     * @deprecated Collapsed rails are 96dp in M3 Expressive. `compact` is a
     * legacy 80dp opt-in; `standard` and `wide` both render the 96dp
     * collapsed rail. Use `expanded` for the wide labelled rail.
     */
    size?: "compact" | "standard" | "wide";
    /** Keep labels visible, only show the active label, or visually hide all labels. */
    labelVisibility?: "always" | "selected" | "never";
    /**
     * Expanded rail: 220-360dp wide with each label beside its icon
     * (horizontal items) instead of below it.
     */
    expanded?: boolean;
    /** Expanded width in px; clamped to 220-360. Defaults to 256. */
    expandedWidth?: number;
    /**
     * `standard` (default) is in-flow. `modal` overlays the content with a
     * scrim and closes on Escape or a scrim click.
     */
    variant?: NavigationRailVariant;
    /** Modal only: controlled open state. */
    open?: boolean;
    /** Modal only: initial open state when uncontrolled. Defaults to open. */
    defaultOpen?: boolean;
    /** Modal only: called when Escape/scrim requests a close (or an open). */
    onOpenChange?: (open: boolean) => void;
    /** Modal only: accessible name for the scrim dismiss control. */
    scrimLabel?: string;
}

/** Medium-window destinations. Render this in `NavigationSuite`'s `rail` slot. */
const NavigationRail = forwardRef<HTMLElement, NavigationRailProps>(
    (
        {
            label,
            header,
            footer,
            children,
            size = "standard",
            labelVisibility = "always",
            expanded = false,
            expandedWidth = NAVIGATION_RAIL_EXPANDED_DEFAULT_WIDTH,
            variant = "standard",
            open,
            defaultOpen,
            onOpenChange,
            scrimLabel = "Close navigation",
            className,
            style,
            onKeyDown,
            ...props
        },
        ref
    ) => {
        const isModal = variant === "modal";
        const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen ?? true);
        const isOpen = !isModal || (open ?? uncontrolledOpen);
        const asideRef = useRef<HTMLElement | null>(null);

        const requestOpenChange = useCallback(
            (nextOpen: boolean) => {
                if (open === undefined) {
                    setUncontrolledOpen(nextOpen);
                }
                onOpenChange?.(nextOpen);
            },
            [open, onOpenChange]
        );

        // Modal rail: Escape closes from anywhere while it is open, not only
        // when focus happens to be inside the rail.
        useEffect(() => {
            if (!isModal || !isOpen || typeof document === "undefined") return;
            const handleKeyDown = (event: KeyboardEvent) => {
                if (event.key === "Escape") {
                    event.preventDefault();
                    requestOpenChange(false);
                }
            };
            document.addEventListener("keydown", handleKeyDown);
            return () => document.removeEventListener("keydown", handleKeyDown);
        }, [isModal, isOpen, requestOpenChange]);

        // Move focus to the first destination when the modal rail opens so
        // keyboard users land on navigation, not on the scrim.
        const wasOpenRef = useRef(false);
        const previouslyFocusedRef = useRef<HTMLElement | null>(null);
        useEffect(() => {
            if (isModal && isOpen && !wasOpenRef.current) {
                previouslyFocusedRef.current =
                    document.activeElement instanceof HTMLElement
                        ? document.activeElement
                        : null;
                const first =
                    asideRef.current?.querySelector<HTMLElement>(
                        'ul a[href], ul button:not([disabled]), ul [tabindex]:not([tabindex="-1"])'
                    ) ??
                    asideRef.current?.querySelector<HTMLElement>(
                        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                    );
                first?.focus();
            } else if (isModal && !isOpen && wasOpenRef.current) {
                previouslyFocusedRef.current?.focus();
                previouslyFocusedRef.current = null;
            }
            wasOpenRef.current = isModal && isOpen;
        }, [isModal, isOpen]);

        if (isModal && !isOpen) {
            return null;
        }

        const clampedExpandedWidth = Math.min(
            NAVIGATION_RAIL_EXPANDED_MAX_WIDTH,
            Math.max(
                NAVIGATION_RAIL_EXPANDED_MIN_WIDTH,
                Number.isFinite(expandedWidth)
                    ? expandedWidth
                    : NAVIGATION_RAIL_EXPANDED_DEFAULT_WIDTH
            )
        );

        const setAsideRef = (node: HTMLElement | null) => {
            asideRef.current = node;
            if (typeof ref === "function") {
                ref(node);
            } else if (ref) {
                ref.current = node;
            }
        };

        const rail = (
            <aside
                {...props}
                ref={setAsideRef}
                data-size={size}
                data-variant={variant}
                data-expanded={expanded ? "true" : "false"}
                role={isModal ? "dialog" : undefined}
                aria-modal={isModal ? true : undefined}
                aria-label={isModal ? label : undefined}
                style={
                    {
                        "--yakad-navigation-rail-expanded-width": `${clampedExpandedWidth}px`,
                        ...style,
                    } as CSSProperties
                }
                onKeyDown={(event) => {
                    onKeyDown?.(event);
                    if (isModal && event.key === "Escape" && !event.defaultPrevented) {
                        event.preventDefault();
                        requestOpenChange(false);
                    }
                }}
                className={[styles.rail, className].filter(Boolean).join(" ")}
            >
                <NavigationBar
                    orientation="vertical"
                    itemLayout={expanded ? "horizontal" : "vertical"}
                    labelVisibility={expanded ? "always" : labelVisibility}
                    aria-label={label}
                    className={styles.navigation}
                >
                    {header && <div className={styles.header}>{header}</div>}
                    <NavigationBarList>{children}</NavigationBarList>
                    {footer && <div className={styles.footer}>{footer}</div>}
                </NavigationBar>
            </aside>
        );

        if (!isModal) {
            return rail;
        }

        return (
            <div
                className={styles.modalRoot}
                data-variant="modal"
                onKeyDown={(event) => {
                    if (event.key !== "Tab") return;
                    // Keep Tab inside the modal rail (destinations + scrim).
                    const focusable = Array.from(
                        event.currentTarget.querySelectorAll<HTMLElement>(
                            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                        )
                    );
                    if (focusable.length === 0) return;
                    const first = focusable[0];
                    const last = focusable[focusable.length - 1];
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }}
            >
                <button
                    type="button"
                    className={styles.scrim}
                    aria-label={scrimLabel}
                    onClick={() => requestOpenChange(false)}
                />
                {rail}
            </div>
        );
    }
);

NavigationRail.displayName = "NavigationRail";

export { NavigationRail };
