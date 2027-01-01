"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import styles from "../Overlay/Overlay.module.css";
import { cx, type OverlayDataSlotProps } from "../Overlay/utils";

export const TooltipProvider = TooltipPrimitive.Provider;
export type TooltipProviderProps = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Provider>;
export const Tooltip = TooltipPrimitive.Root;
export type TooltipProps = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>;

export type TooltipTriggerProps = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger> & OverlayDataSlotProps;
export const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(
    ({ className, "data-slot": dataSlot = "tooltip-trigger", ...props }, ref) => (
        <TooltipPrimitive.Trigger {...props} ref={ref} data-slot={dataSlot} className={className} />
    ),
);
TooltipTrigger.displayName = "TooltipTrigger";

export type TooltipVariant = "plain" | "rich";

/**
 * M3 plain tooltips never show an arrow; only the rich variant may. The
 * content publishes its variant so a stray <TooltipArrow> inside a plain
 * tooltip renders nothing instead of breaking the spec.
 */
const TooltipVariantContext = React.createContext<TooltipVariant>("plain");

export interface TooltipContentProps extends React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> {
    /** Plain (default, label-small, no arrow) or rich (roomier, arrow allowed). */
    variant?: TooltipVariant;
    "data-slot"?: string;
}
export const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(
    (
        {
            className,
            variant = "plain",
            sideOffset = 6,
            collisionPadding = 8,
            children,
            "data-slot": dataSlot = "tooltip-content",
            ...props
        },
        ref,
    ) => (
        <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
                {...props}
                ref={ref}
                sideOffset={sideOffset}
                collisionPadding={collisionPadding}
                data-slot={dataSlot}
                data-variant={variant}
                className={cx(styles.tooltipContent, className)}
            >
                <TooltipVariantContext.Provider value={variant}>
                    {children}
                </TooltipVariantContext.Provider>
            </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
    ),
);
TooltipContent.displayName = "TooltipContent";

export type TooltipArrowProps = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Arrow> & OverlayDataSlotProps;
export const TooltipArrow = React.forwardRef<SVGSVGElement, TooltipArrowProps>(
    ({ className, "data-slot": dataSlot = "tooltip-arrow", ...props }, ref) => {
        const variant = React.useContext(TooltipVariantContext);
        if (variant !== "rich") return null;
        return (
            <TooltipPrimitive.Arrow {...props} ref={ref} data-slot={dataSlot} className={cx(styles.tooltipArrow, className)} />
        );
    },
);
TooltipArrow.displayName = "TooltipArrow";
