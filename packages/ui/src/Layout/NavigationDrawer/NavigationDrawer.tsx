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
    closeLabel?: string;
    closeOnScrimClick?: boolean;
}

export type NavigationDrawerProps = NavigationDrawerBaseProps & (
    | {
        /** Controlled open state. The dialog only opens/closes when this changes. */
        open: boolean;
        onOpenChange: (open: boolean) => void;
        defaultOpen?: never;
    }
    | {
        /** Uncontrolled open state, seeded by `defaultOpen`. */
        open?: undefined;
        onOpenChange?: (open: boolean) => void;
        defaultOpen?: boolean;
    }
);

/** Expanded-window destinations. Render this in `NavigationSuite`'s `drawer` slot. */
const NavigationDrawer = forwardRef<HTMLDialogElement, NavigationDrawerProps>(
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
            closeLabel = "Close navigation",
            closeOnScrimClick = true,
            className,
            onClick,
            onCancel,
            ...dialogProps
        },
        forwardedRef
    ) => {
        const dialogRef = useRef<HTMLDialogElement>(null);
        const titleId = useId();
        const descriptionId = useId();
        const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
        const isControlled = open !== undefined;
        const isOpen = isControlled ? open : uncontrolledOpen;

        // The effect is the single driver of the native dialog. Close
        // affordances below only *request* a change through onOpenChange, so
        // a controlled parent that does not update `open` cannot desync the
        // dialog from the prop. Running on every render also re-syncs the
        // dialog if something else (e.g. a form with method="dialog", or a
        // ref call) opened/closed it behind our back.
        useEffect(() => {
            const dialog = dialogRef.current;
            if (!dialog) return;

            if (isOpen && !dialog.open) {
                dialog.showModal();
            } else if (!isOpen && dialog.open) {
                dialog.close();
            }
        });

        const requestOpenChange = (nextOpen: boolean) => {
            if (!isControlled) {
                setUncontrolledOpen(nextOpen);
            }
            onOpenChange?.(nextOpen);
        };

        const setDialogRef = (node: HTMLDialogElement | null) => {
            dialogRef.current = node;
            if (typeof forwardedRef === "function") {
                forwardedRef(node);
            } else if (forwardedRef) {
                forwardedRef.current = node;
            }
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

        return (
            <dialog
                {...dialogProps}
                ref={setDialogRef}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                data-side={side}
                data-size={size}
                className={[styles.dialog, className].filter(Boolean).join(" ")}
                onClose={handleClose}
                onCancel={handleCancel}
                onClick={handleClick}
            >
                <section className={styles.panel}>
                    <header className={styles.header}>
                        <div className={styles.heading}>
                            <h2 id={titleId} className={styles.title}>{title}</h2>
                            {description && (
                                <p id={descriptionId} className={styles.description}>
                                    {description}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            className={styles.closeButton}
                            aria-label={closeLabel}
                            onClick={() => requestOpenChange(false)}
                        >
                            <span aria-hidden="true">×</span>
                        </button>
                    </header>
                    <div className={styles.content}>{children}</div>
                    {footer && <footer className={styles.footer}>{footer}</footer>}
                </section>
            </dialog>
        );
    }
);

NavigationDrawer.displayName = "NavigationDrawer";

export { NavigationDrawer };
