import {
    forwardRef,
    useId,
    type ReactNode,
    type TextareaHTMLAttributes,
} from "react";
import styles from "../FormControls.module.css";

/** M3 text-field variant, as on `TextField`. */
export type TextAreaVariant = "filled" | "outlined";

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    /**
     * Filled (default, preserving the previous surface-container-highest
     * container, now with the M3 bottom indicator instead of a full
     * outline) or outlined (transparent container, outline border).
     */
    variant?: TextAreaVariant;
    /**
     * Floating label. When set (or when supporting text / icons are set)
     * the textarea is wrapped in the shared M3 text-field chrome; without
     * it the bare textarea is rendered exactly as before.
     */
    label?: string;
    /** Shown under the field; replaced by `errorText` while `error`. */
    supportingText?: ReactNode;
    /** Error message shown in place of `supportingText` while `error`. */
    errorText?: ReactNode;
    error?: boolean;
    leadingIcon?: ReactNode;
    trailingIcon?: ReactNode;
    resize?: "none" | "vertical" | "both";
}

const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
    function TextArea(
        {
            variant = "filled",
            label,
            supportingText,
            errorText,
            error = false,
            leadingIcon,
            trailingIcon,
            resize = "vertical",
            className,
            id,
            placeholder,
            disabled,
            required,
            "aria-describedby": ariaDescribedBy,
            ...props
        },
        ref,
    ) {
        const generatedId = useId();
        const ariaInvalid = props["aria-invalid"];
        const invalid = error || ariaInvalid === true || ariaInvalid === "true";
        const resizeClass = {
            none: styles.textAreaResizeNone,
            vertical: styles.textAreaResizeVertical,
            both: styles.textAreaResizeBoth,
        }[resize];
        const variantClass =
            variant === "outlined" ? styles.textFieldOutlined : styles.textFieldFilled;

        const supportingContent =
            invalid && errorText !== undefined ? errorText : supportingText;
        const hasSupportingText =
            supportingContent !== undefined &&
            supportingContent !== null &&
            supportingContent !== false;
        const wrapped = Boolean(
            label !== undefined || hasSupportingText || leadingIcon || trailingIcon,
        );

        if (!wrapped) {
            return (
                <textarea
                    {...props}
                    ref={ref}
                    id={id}
                    placeholder={placeholder}
                    disabled={disabled}
                    required={required}
                    aria-describedby={ariaDescribedBy}
                    data-slot="textarea"
                    data-yakad-state=""
                    data-invalid={invalid ? "true" : undefined}
                    aria-invalid={invalid || undefined}
                    className={[
                        styles.textArea,
                        variantClass,
                        resizeClass,
                        className,
                    ].filter(Boolean).join(" ")}
                />
            );
        }

        const controlId = id ?? generatedId;
        const supportingTextId = `${controlId}-supporting-text`;
        const describedBy =
            [ariaDescribedBy, hasSupportingText ? supportingTextId : undefined]
                .filter(Boolean)
                .join(" ") || undefined;

        return (
            <div
                className={[styles.textFieldRoot, className].filter(Boolean).join(" ")}
                data-slot="textarea-field"
                data-error={invalid ? "true" : undefined}
                data-disabled={disabled ? "true" : undefined}
            >
                <div
                    className={[
                        styles.textFieldControl,
                        styles.textAreaControl,
                        variantClass,
                    ].join(" ")}
                    data-has-label={label ? "true" : undefined}
                    data-disabled={disabled ? "true" : undefined}
                >
                    {leadingIcon && (
                        <span className={styles.fieldLeadingIcon} aria-hidden="true">
                            {leadingIcon}
                        </span>
                    )}
                    <div className={styles.fieldInputContainer}>
                        <textarea
                            {...props}
                            ref={ref}
                            id={controlId}
                            // A single space keeps :placeholder-shown driving
                            // the floating label when no placeholder is set.
                            placeholder={placeholder ? placeholder : label ? " " : undefined}
                            disabled={disabled}
                            required={required}
                            aria-describedby={describedBy}
                            aria-errormessage={
                                invalid && hasSupportingText ? supportingTextId : undefined
                            }
                            data-slot="textarea"
                            data-yakad-state=""
                            data-invalid={invalid ? "true" : undefined}
                            aria-invalid={invalid || undefined}
                            className={[styles.textArea, resizeClass].join(" ")}
                        />
                        {label && (
                            <label className={styles.fieldLabel} htmlFor={controlId}>
                                {label}
                                {required && <span aria-hidden="true"> *</span>}
                            </label>
                        )}
                    </div>
                    {trailingIcon && (
                        <span className={styles.fieldTrailingIcon}>{trailingIcon}</span>
                    )}
                </div>
                {hasSupportingText && (
                    <div
                        id={supportingTextId}
                        className={styles.fieldSupporting}
                        data-error={invalid ? "true" : undefined}
                        aria-live={invalid ? "polite" : undefined}
                    >
                        {supportingContent}
                    </div>
                )}
            </div>
        );
    },
);

TextArea.displayName = "TextArea";

export { TextArea };
