"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import styles from "../Overlay/Overlay.module.css";
import { cx, type OverlayDataSlotProps } from "../Overlay/utils";

export type BottomSheetProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root>;
export type BottomSheetSize = "small" | "medium" | "large" | "full";

/**
 * The root owns the open state (controlled or not) so a swipe-down on the
 * handle/header can dismiss the sheet through the same `onOpenChange` path
 * as Escape / outside interaction.
 */
const BottomSheetDismissContext = React.createContext<(() => void) | null>(null);

export const BottomSheet = ({ open: openProp, defaultOpen, onOpenChange, children, ...props }: BottomSheetProps) => {
    const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false);
    const open = openProp ?? uncontrolledOpen;
    const handleOpenChange = React.useCallback(
        (next: boolean) => {
            if (openProp === undefined) setUncontrolledOpen(next);
            onOpenChange?.(next);
        },
        [openProp, onOpenChange],
    );
    const dismiss = React.useCallback(() => handleOpenChange(false), [handleOpenChange]);
    return (
        <BottomSheetDismissContext.Provider value={dismiss}>
            <DialogPrimitive.Root {...props} open={open} onOpenChange={handleOpenChange}>
                {children}
            </DialogPrimitive.Root>
        </BottomSheetDismissContext.Provider>
    );
};
BottomSheet.displayName = "BottomSheet";

export type BottomSheetTriggerProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger> & OverlayDataSlotProps;
export const BottomSheetTrigger = React.forwardRef<HTMLButtonElement, BottomSheetTriggerProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-trigger", ...props }, ref) => (
        <DialogPrimitive.Trigger {...props} ref={ref} data-slot={dataSlot} className={className} />
    ),
);
BottomSheetTrigger.displayName = "BottomSheetTrigger";

/** Pointer handlers the content lends to its handle/header drag regions. */
interface BottomSheetDragHandlers {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => void;
    onLostPointerCapture: (event: React.PointerEvent<HTMLDivElement>) => void;
}
const BottomSheetDragContext = React.createContext<BottomSheetDragHandlers | null>(null);

/** Dragging starts on the handle/header, never on controls inside them. */
const INTERACTIVE_SELECTOR =
    'button, a, input, select, textarea, [role="button"], [contenteditable="true"]';
/** A downward flick faster than this (px/ms) dismisses even if short. */
const FLICK_VELOCITY = 0.5;
const FLICK_MIN_DISTANCE = 24;

export interface BottomSheetContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
    size?: BottomSheetSize;
    /**
     * When false, Escape, outside interaction, and swipe-down do not dismiss
     * the sheet.
     */
    dismissible?: boolean;
    overlayClassName?: string;
    "data-slot"?: string;
}
export const BottomSheetContent = React.forwardRef<HTMLDivElement, BottomSheetContentProps>(
    (
        {
            children,
            className,
            size = "medium",
            dismissible = true,
            overlayClassName,
            onEscapeKeyDown,
            onInteractOutside,
            onAnimationEnd,
            style,
            "data-slot": dataSlot = "bottom-sheet-content",
            ...props
        },
        ref,
    ) => {
        const dismiss = React.useContext(BottomSheetDismissContext);
        const contentRef = React.useRef<HTMLDivElement | null>(null);
        const dragRef = React.useRef<{
            pointerId: number;
            startY: number;
            startTime: number;
            height: number;
            delta: number;
        } | null>(null);
        const timersRef = React.useRef<number[]>([]);
        const [dragOffset, setDragOffset] = React.useState(0);
        const [phase, setPhase] = React.useState<"idle" | "dragging" | "settling">("idle");
        const [entered, setEntered] = React.useState(false);

        React.useEffect(
            () => () => {
                timersRef.current.forEach((timer) => window.clearTimeout(timer));
            },
            [],
        );

        const later = React.useCallback((fn: () => void, ms: number) => {
            timersRef.current.push(window.setTimeout(fn, ms));
        }, []);

        /** Animate back to rest (below-threshold release, or a refused close). */
        const snapBack = React.useCallback(() => {
            setPhase("settling");
            setDragOffset(0);
            later(() => setPhase("idle"), 350);
        }, [later]);

        const finishDrag = React.useCallback(
            (delta: number, elapsed: number, height: number) => {
                // Dismiss past a quarter of the sheet height (clamped to
                // 72-160px) or on a fast downward flick; otherwise snap back.
                const threshold = Math.max(72, Math.min(160, height * 0.25));
                const velocity = delta / Math.max(1, elapsed);
                const shouldDismiss =
                    dismissible &&
                    dismiss !== null &&
                    (delta >= threshold || (delta >= FLICK_MIN_DISTANCE && velocity >= FLICK_VELOCITY));
                if (!shouldDismiss) {
                    snapBack();
                    return;
                }
                const reducedMotion = window.matchMedia?.(
                    "(prefers-reduced-motion: reduce)",
                ).matches;
                if (reducedMotion) {
                    setPhase("idle");
                    setDragOffset(0);
                    dismiss();
                    return;
                }
                // Slide the rest of the way out, then close through the root.
                setPhase("settling");
                setDragOffset(height);
                later(() => {
                    dismiss();
                    // A controlled parent may refuse the close; if the sheet
                    // is still open once the exit would have finished, bring
                    // it back instead of leaving it off-screen.
                    later(() => {
                        if (contentRef.current?.dataset.state === "open") snapBack();
                    }, 400);
                }, 220);
            },
            [dismiss, dismissible, later, snapBack],
        );

        const dragHandlers: BottomSheetDragHandlers = {
            onPointerDown: (event) => {
                if (!dismissible || phase === "settling") return;
                if (!event.isPrimary || event.button !== 0) return;
                const target = event.target as HTMLElement;
                if (target.closest(INTERACTIVE_SELECTOR)) return;
                dragRef.current = {
                    pointerId: event.pointerId,
                    startY: event.clientY,
                    startTime: event.timeStamp,
                    height: contentRef.current?.offsetHeight ?? 0,
                    delta: 0,
                };
                try {
                    event.currentTarget.setPointerCapture(event.pointerId);
                } catch {
                    // Pointer capture is best-effort; move/up still fire on
                    // the drag region for mouse and most touch browsers.
                }
                setPhase("dragging");
            },
            onPointerMove: (event) => {
                const drag = dragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                drag.delta = Math.max(0, event.clientY - drag.startY);
                setDragOffset(drag.delta);
            },
            onPointerUp: (event) => {
                const drag = dragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                dragRef.current = null;
                finishDrag(drag.delta, event.timeStamp - drag.startTime, drag.height);
            },
            onPointerCancel: (event) => {
                const drag = dragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                dragRef.current = null;
                snapBack();
            },
            onLostPointerCapture: (event) => {
                const drag = dragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                dragRef.current = null;
                snapBack();
            },
        };

        const setRef = (node: HTMLDivElement | null) => {
            contentRef.current = node;
            if (typeof ref === "function") ref(node);
            else if (ref) ref.current = node;
        };

        return (
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay
                    data-slot="bottom-sheet-overlay"
                    className={cx(styles.overlay, overlayClassName)}
                />
                <DialogPrimitive.Content
                    {...props}
                    ref={setRef}
                    data-slot={dataSlot}
                    data-size={size}
                    data-dragging={phase === "dragging" ? "true" : undefined}
                    data-settling={phase === "settling" ? "true" : undefined}
                    data-entered={entered ? "true" : undefined}
                    className={cx(styles.bottomSheetContent, className)}
                    style={{
                        ...style,
                        transform:
                            phase !== "idle" || dragOffset > 0
                                ? `translateY(${dragOffset}px)`
                                : style?.transform,
                    }}
                    onAnimationEnd={(event) => {
                        if (event.target === event.currentTarget) {
                            if (event.currentTarget.dataset.state === "open") setEntered(true);
                            if (event.currentTarget.dataset.state === "closed") setEntered(false);
                        }
                        onAnimationEnd?.(event);
                    }}
                    onEscapeKeyDown={(event) => {
                        if (!dismissible) event.preventDefault();
                        onEscapeKeyDown?.(event);
                    }}
                    onInteractOutside={(event) => {
                        if (!dismissible) event.preventDefault();
                        onInteractOutside?.(event);
                    }}
                >
                    <BottomSheetDragContext.Provider value={dragHandlers}>
                        {children}
                    </BottomSheetDragContext.Provider>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        );
    },
);
BottomSheetContent.displayName = "BottomSheetContent";

export type BottomSheetTitleProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title> & OverlayDataSlotProps;
export const BottomSheetTitle = React.forwardRef<HTMLHeadingElement, BottomSheetTitleProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-title", ...props }, ref) => (
        <DialogPrimitive.Title {...props} ref={ref} data-slot={dataSlot} className={cx(styles.dialogTitle, className)} />
    ),
);
BottomSheetTitle.displayName = "BottomSheetTitle";

export type BottomSheetDescriptionProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description> & OverlayDataSlotProps;
export const BottomSheetDescription = React.forwardRef<HTMLParagraphElement, BottomSheetDescriptionProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-description", ...props }, ref) => (
        <DialogPrimitive.Description {...props} ref={ref} data-slot={dataSlot} className={cx(styles.dialogDescription, className)} />
    ),
);
BottomSheetDescription.displayName = "BottomSheetDescription";

export type BottomSheetCloseProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close> & OverlayDataSlotProps;
export const BottomSheetClose = React.forwardRef<HTMLButtonElement, BottomSheetCloseProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-close", ...props }, ref) => (
        <DialogPrimitive.Close {...props} ref={ref} data-slot={dataSlot} className={cx(styles.dialogClose, className)} />
    ),
);
BottomSheetClose.displayName = "BottomSheetClose";

/** Merge the caller's pointer handlers with the swipe-to-dismiss handlers. */
function useDragRegionProps(props: React.ComponentPropsWithoutRef<"div">) {
    const drag = React.useContext(BottomSheetDragContext);
    const {
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel,
        onLostPointerCapture,
        ...rest
    } = props;
    return {
        ...rest,
        "data-drag-region": drag ? "true" : undefined,
        onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
            onPointerDown?.(event);
            if (!event.defaultPrevented) drag?.onPointerDown(event);
        },
        onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
            onPointerMove?.(event);
            if (!event.defaultPrevented) drag?.onPointerMove(event);
        },
        onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => {
            onPointerUp?.(event);
            if (!event.defaultPrevented) drag?.onPointerUp(event);
        },
        onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => {
            onPointerCancel?.(event);
            if (!event.defaultPrevented) drag?.onPointerCancel(event);
        },
        onLostPointerCapture: (event: React.PointerEvent<HTMLDivElement>) => {
            onLostPointerCapture?.(event);
            if (!event.defaultPrevented) drag?.onLostPointerCapture(event);
        },
    };
}

export interface BottomSheetRegionProps extends React.ComponentPropsWithoutRef<"div">, OverlayDataSlotProps {}
export const BottomSheetHeader = React.forwardRef<HTMLDivElement, BottomSheetRegionProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-header", ...props }, ref) => {
        const dragProps = useDragRegionProps(props);
        return (
            <div {...dragProps} ref={ref} data-slot={dataSlot} className={cx(styles.bottomSheetHeader, className)} />
        );
    },
);
BottomSheetHeader.displayName = "BottomSheetHeader";

export const BottomSheetFooter = React.forwardRef<HTMLDivElement, BottomSheetRegionProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-footer", ...props }, ref) => (
        <div {...props} ref={ref} data-slot={dataSlot} className={cx(styles.bottomSheetFooter, className)} />
    ),
);
BottomSheetFooter.displayName = "BottomSheetFooter";

export interface BottomSheetHandleProps extends React.ComponentPropsWithoutRef<"div">, OverlayDataSlotProps {}
export const BottomSheetHandle = React.forwardRef<HTMLDivElement, BottomSheetHandleProps>(
    ({ className, "data-slot": dataSlot = "bottom-sheet-handle", ...props }, ref) => {
        const dragProps = useDragRegionProps(props);
        return (
            <div {...dragProps} ref={ref} data-slot={dataSlot} aria-hidden="true" className={cx(styles.bottomSheetHandle, className)} />
        );
    },
);
BottomSheetHandle.displayName = "BottomSheetHandle";
