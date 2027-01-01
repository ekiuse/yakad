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
    /**
     * Show the Material 3 check (selected) / close (unselected) icon inside
     * the handle. With icons the unselected handle grows from 16px to 24px
     * so the icon fits. Defaults to true.
     */
    showIcons?: boolean;
};

const Switch = forwardRef<ElementRef<typeof SwitchPrimitive.Root>, SwitchProps>(
    function Switch(
        {
            error = false,
            showIcons = true,
            className,
            children,
            "aria-invalid": ariaInvalid,
            ...props
        },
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
                data-show-icons={showIcons ? "true" : undefined}
                data-invalid={invalid ? "true" : undefined}
                aria-invalid={error ? true : ariaInvalid}
                className={[
                    styles.switchRoot,
                    showIcons ? styles.switchWithIcons : undefined,
                    className,
                ].filter(Boolean).join(" ")}
            >
                <SwitchPrimitive.Thumb className={styles.switchThumb}>
                    {showIcons && (
                        <>
                            <span
                                aria-hidden="true"
                                className={`${styles.switchIcon} ${styles.switchIconCheck}`}
                            >
                                <svg viewBox="0 0 16 16" fill="none" focusable="false">
                                    <path
                                        d="M3 8.5 6.5 12 13 4.5"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </span>
                            <span
                                aria-hidden="true"
                                className={`${styles.switchIcon} ${styles.switchIconClose}`}
                            >
                                <svg viewBox="0 0 16 16" fill="none" focusable="false">
                                    <path
                                        d="M4.5 4.5l7 7M11.5 4.5l-7 7"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </span>
                        </>
                    )}
                </SwitchPrimitive.Thumb>
                {children}
            </SwitchPrimitive.Root>
        );
    },
);

Switch.displayName = "Switch";

export { Switch };
