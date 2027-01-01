"use client";


import {
    forwardRef,
    useId,
    type ComponentPropsWithoutRef,
    type ReactNode,
} from "react";
import { cva, type VariantProps } from "class-variance-authority";
import styles from "./TextField.module.css";

const textFieldVariants = cva(styles.root, {
    variants: {
        variant: {
            filled: styles.filled,
            outlined: styles.outlined,
        },
    },
    defaultVariants: {
        variant: "filled",
    },
});

export type TextFieldComponentVariant = "filled" | "outlined";

export type TextFieldProps = Omit<
    ComponentPropsWithoutRef<"input">,
    "size"
> &
    Omit<VariantProps<typeof textFieldVariants>, "variant"> & {
        /** M3 filled (default) or outlined text field. */
        variant?: TextFieldComponentVariant;
        label: string;
        /** Shown under the field; replaced by `errorText` while `error`. */
        supportingText?: ReactNode;
        /** Error message shown in place of `supportingText` while `error`. */
        errorText?: ReactNode;
        error?: boolean;
        leadingIcon?: ReactNode;
        trailingIcon?: ReactNode;
        prefix?: ReactNode;
        suffix?: ReactNode;
        className?: string;
    };

const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
    (
        {
            variant = "filled",
            label,
            supportingText,
            errorText,
            error = false,
            placeholder,
            leadingIcon,
            trailingIcon,
            prefix,
            suffix,
            disabled = false,
            required = false,
            id,
            className,
            "aria-describedby": ariaDescribedBy,
            ...props
        },
        ref
    ) => {
        const generatedId = useId();
        const inputId = id ?? generatedId;
        const supportingTextId = `${inputId}-supporting-text`;

        const supportingContent = error && errorText !== undefined
            ? errorText
            : supportingText;
        const hasSupportingText = supportingContent !== undefined
            && supportingContent !== null
            && supportingContent !== false;
        const describedBy = [
            ariaDescribedBy,
            hasSupportingText ? supportingTextId : undefined,
        ]
            .filter(Boolean)
            .join(" ") || undefined;

        return (
            <div
                className={textFieldVariants({
                    variant,
                    className,
                })}
                data-error={error ? "true" : undefined}
                data-disabled={disabled ? "true" : undefined}
                data-readonly={props.readOnly ? "true" : undefined}
            >
                <div className={styles.control}>
                    {leadingIcon && (
                        <span
                            className={styles.leadingIcon}
                            aria-hidden="true"
                        >
                            {leadingIcon}
                        </span>
                    )}

                    {prefix && (
                        <span className={styles.prefix}>
                            {prefix}
                        </span>
                    )}

                    <div className={styles.inputContainer}>
                        <input
                            {...props}
                            ref={ref}
                            id={inputId}
                            disabled={disabled}
                            required={required}
                            placeholder={placeholder ? placeholder : " "}
                            aria-invalid={error || undefined}
                            aria-describedby={describedBy}
                            aria-errormessage={error && hasSupportingText ? supportingTextId : undefined}
                            className={styles.input}
                        />

                        <label
                            htmlFor={inputId}
                            className={styles.label}
                        >
                            {label}
                            {required && (
                                <span className={styles.required} aria-hidden="true">
                                    {" "}*
                                </span>
                            )}
                        </label>
                    </div>

                    {suffix && (
                        <span className={styles.suffix}>
                            {suffix}
                        </span>
                    )}

                    {trailingIcon && (
                        <span className={styles.trailingIcon}>
                            {trailingIcon}
                        </span>
                    )}
                </div>

                {hasSupportingText && (
                    <div
                        id={supportingTextId}
                        className={styles.supporting}
                        aria-live={error ? "polite" : undefined}
                    >
                        {supportingContent}
                    </div>
                )}
            </div>
        );
    }
);

TextField.displayName = "TextField";

export {
    TextField,
    textFieldVariants,
};
