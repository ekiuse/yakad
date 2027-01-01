"use client";

import {
    forwardRef,
    useEffect,
    useId,
    useRef,
    useState,
    type ComponentPropsWithoutRef,
    type ReactNode,
} from "react";
import styles from "./NavigationDrawer.module.css";

export type NavigationDrawerSide = "start" | "end";
export type NavigationDrawerSize = "compact" | "medium" | "expanded";
/**
 * `modal` (default) overlays content in the native dialog top layer.
 * `standard` is the permanent, non-modal drawer: always in-flow, with no
 * scrim, no close button, and no focus trapping.
 */
export type NavigationDrawerVariant = "modal" | "standard";

/** Keep in sync with the exit animation in NavigationDrawer.module.css. */
const EXIT_DURATION_MS = 200;

interface NavigationDrawerBaseProps extends Omit<
    ComponentPropsWithoutRef<"dialog">,
    "children" | "open" | "onClose" | "title"
> {
    title: ReactNode;
    description?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    side?: NavigationDrawerSide;
    size?: NavigationDrawerSize;
    variant?: NavigationDrawerVariant;
    closeLabel?: string;
    closeOnScrimClick?: boolean;
}

export type NavigationDrawerProps = NavigationDrawerBaseProps & (
    | {
        /** Controlled open state. The dialog only opens/closes when this changes. Ignored by the permanent `standard` variant. */
        open: boolean;
        onOpenChange: (open: boolean) => void;
        defaultOpen?: never;
    }
    | {
        /** Uncontrolled open state, seeded by `defaultOpen`. Ignored by the permanent `standard` variant. */
        open?: undefined;
        onOpenChange?: (open: boolean) => void;
        defaultOpen?: boolean;
    }
);

/** Expanded-window destinations. Render this in `NavigationSuite`'s `drawer` slot. */
const NavigationDrawer = forwardRef<HTMLElement, NavigationDrawerProps>(
    (
        {
            open,
            defaultOpen = false,
            onOpenChange,
            title,
            description,
            children,
            footer,
            side = "start",
            size = "medium",
            variant = "modal",
            closeLabel = "Close navigation",
            closeOnScrimClick = true,
            className,
            onClick,
            onCancel,
            ...dialogProps
        },
        forwardedRef
    ) => {
        const isStandard = variant === "standard";
        const dialogRef = useRef<HTMLDialogElement>(null);
        const contentRef = useRef<HTMLDivElement>(null);
        const panelRef = useRef<HTMLElement>(null);
        const titleId = useId();
        const descriptionId = useId();
        const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
        const [isClosing, setIsClosing] = useState(false);
        const isControlled = open !== undefined;
        const isOpen = isControlled ? open : uncontrolledOpen;
        const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
        const wasOpenRef = useRef(false);

        const clearCloseTimer = () => {
            if (closeTimerRef.current !== null) {
                clearTimeout(closeTimerRef.current);
                closeTimerRef.current = null;
            }
        };

        useEffect(() => clearCloseTimer, []);

        // The effect is the single driver of the native dialog. Close
        // affordances below only *request* a change through onOpenChange, so
        // a controlled parent that does not update `open` cannot desync the
        // dialog from the prop. Running on every render also re-syncs the
        // dialog if something else (e.g. a form with method="dialog", or a
        // ref call) opened/closed it behind our back.
        //
        // Closing is two-phase so the panel can slide out: the dialog stays
        // in the top layer with data-state="closing" for the exit animation,
        // then close() removes it. Reopening mid-exit cancels the timer.
        // No dependency array on purpose: see the re-sync note above. The
        // setIsClosing calls are guarded so they cannot loop.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        useEffect(() => {
            if (isStandard) {
                wasOpenRef.current = false;
                return;
            }
            const dialog = dialogRef.current;
            if (!dialog) return;

            const transitionedToOpen = isOpen && !wasOpenRef.current;
            wasOpenRef.current = isOpen;

            if (isOpen) {
                clearCloseTimer();
                if (isClosing) {
                    setIsClosing(false);
                }
                if (!dialog.open) {
                    dialog.showModal();
                }
                if (transitionedToOpen) {
                    // Initial focus goes to the first destination, not the
                    // close button (which precedes the destinations in the
                    // DOM and would otherwise win showModal's autofocus).
                    // An explicit autofocus in the content is respected.
                    if (!dialog.querySelector("[autofocus]")) {
                        const firstDestination =
                            contentRef.current?.querySelector<HTMLElement>(
                                'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                            );
                        (firstDestination ?? panelRef.current)?.focus();
                    }
                }
            } else if (dialog.open && closeTimerRef.current === null) {
                const prefersReducedMotion =
                    typeof window !== "undefined" &&
                    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                if (prefersReducedMotion) {
                    dialog.close();
                    return;
                }
                setIsClosing(true);
                closeTimerRef.current = setTimeout(() => {
                    closeTimerRef.current = null;
                    setIsClosing(false);
                    dialogRef.current?.close();
                }, EXIT_DURATION_MS);
            }
        });

        const requestOpenChange = (nextOpen: boolean) => {
            if (!isControlled) {
                setUncontrolledOpen(nextOpen);
            }
            onOpenChange?.(nextOpen);
        };

        const setForwardedRef = (node: HTMLElement | null) => {
            if (typeof forwardedRef === "function") {
                forwardedRef(node);
            } else if (forwardedRef) {
                forwardedRef.current = node;
            }
        };

        const setDialogRef = (node: HTMLDialogElement | null) => {
            dialogRef.current = node;
            setForwardedRef(node);
        };

        const handleClose = () => {
            // Fires for effect-driven closes too; those already reflect the
            // current state, so there is nothing to report or repair.
            if (!isOpen) return;
            // The dialog closed natively while state says it should be open
            // (Escape is intercepted in handleCancel, so this is an external
            // close). Report the request, then re-sync with the state: in
            // uncontrolled mode the request updates state and it stays
            // closed; in controlled mode it reopens unless/until the parent
            // updates `open`, at which point the effect closes it.
            requestOpenChange(false);
            const dialog = dialogRef.current;
            if (isControlled && dialog && !dialog.open) {
                dialog.showModal();
            }
        };

        const handleCancel: ComponentPropsWithoutRef<"dialog">["onCancel"] = (event) => {
            onCancel?.(event);
            const vetoed = event.defaultPrevented;
            // Never let the browser close the dialog on Escape by itself:
            // that would desync it from a controlled `open` prop. Route the
            // request through onOpenChange and let the effect close it.
            event.preventDefault();
            if (!vetoed) {
                requestOpenChange(false);
            }
        };

        const handleClick: ComponentPropsWithoutRef<"dialog">["onClick"] = (event) => {
            onClick?.(event);
            if (
                closeOnScrimClick &&
                !event.defaultPrevented &&
                event.target === event.currentTarget &&
                dialogRef.current?.open
            ) {
                requestOpenChange(false);
            }
        };

        const panel = (
            <section ref={panelRef} tabIndex={-1} className={styles.panel}>
                <header className={styles.header}>
                    <div className={styles.heading}>
                        <h2 id={titleId} className={styles.title}>{title}</h2>
                        {description && (
                            <p id={descriptionId} className={styles.description}>
                                {description}
                            </p>
                        )}
                    </div>
                    {!isStandard && (
                        <button
                            type="button"
                            className={styles.closeButton}
                            aria-label={closeLabel}
                            onClick={() => requestOpenChange(false)}
                        >
                            <span aria-hidden="true">×</span>
                        </button>
                    )}
                </header>
                <div ref={contentRef} className={styles.content}>{children}</div>
                {footer && <footer className={styles.footer}>{footer}</footer>}
            </section>
        );

        if (isStandard) {
            // Permanent drawer: in-flow landmark, always visible. `open`,
            // scrim clicks and Escape do not apply.
            return (
                <aside
                    {...(dialogProps as ComponentPropsWithoutRef<"aside">)}
                    ref={setForwardedRef}
                    aria-labelledby={titleId}
                    aria-describedby={description ? descriptionId : undefined}
                    data-side={side}
                    data-size={size}
                    data-variant="standard"
                    data-state="open"
                    onClick={onClick as ComponentPropsWithoutRef<"aside">["onClick"]}
                    className={[styles.standard, className].filter(Boolean).join(" ")}
                >
                    {panel}
                </aside>
            );
        }

        return (
            <dialog
                {...dialogProps}
                ref={setDialogRef}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                data-side={side}
                data-size={size}
                data-variant="modal"
                data-state={isClosing ? "closing" : isOpen ? "open" : "closed"}
                className={[styles.dialog, className].filter(Boolean).join(" ")}
                onClose={handleClose}
                onCancel={handleCancel}
                onClick={handleClick}
            >
                {panel}
            </dialog>
        );
    }
);

NavigationDrawer.displayName = "NavigationDrawer";

export { NavigationDrawer };
