"use client";

import {
    forwardRef,
    type ComponentPropsWithoutRef,
    type ElementRef,
} from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import styles from "../FormControls.module.css";

export type SwitchProps = Omit<
    ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>,
    "asChild"
> & {
    error?: boolean;
};

const Switch = forwardRef<ElementRef<typeof SwitchPrimitive.Root>, SwitchProps>(
    function Switch(
        { error = false, className, children, "aria-invalid": ariaInvalid, ...props },
        ref,
    ) {
        // `error` wins when set; otherwise preserve the caller's
        // aria-invalid, including an explicit false / "grammar" / "spelling".
        const invalid =
            error ||
            ariaInvalid === true ||
            ariaInvalid === "true" ||
            ariaInvalid === "grammar" ||
            ariaInvalid === "spelling";
        return (
            <SwitchPrimitive.Root
                {...props}
                ref={ref}
                data-slot="switch"
                data-yakad-state=""
                data-invalid={invalid ? "true" : undefined}
                aria-invalid={error ? true : ariaInvalid}
                className={[styles.switchRoot, className].filter(Boolean).join(" ")}
            >
                <SwitchPrimitive.Thumb className={styles.switchThumb} />
                {children}
            </SwitchPrimitive.Root>
        );
    },
);

Switch.displayName = "Switch";

export { Switch };
