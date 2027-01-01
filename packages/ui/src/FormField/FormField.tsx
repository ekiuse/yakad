"use client";

import {
    cloneElement,
    createContext,
    Fragment,
    isValidElement,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useState,
    type HTMLAttributes,
    type LabelHTMLAttributes,
    type ReactElement,
    type ReactNode,
} from "react";
import styles from "../FormControls.module.css";

type FormFieldPartKind = "label" | "description" | "message";

interface FormFieldContextValue {
    id: string;
    name?: string;
    labelId: string;
    descriptionId: string;
    messageId: string;
    /** Ids of parts that actually render; never reference absent parts. */
    labelIds: string[];
    descriptionIds: string[];
    messageIds: string[];
    disabled: boolean;
    required: boolean;
    invalid: boolean;
    message?: ReactNode;
    registerPart: (kind: FormFieldPartKind, token: string, partId: string | null) => void;
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null);

// Layout effects run before paint on the client, so a part that mounts or
// unmounts updates the control's ARIA references in the same frame. On the
// server they would warn and never run, so fall back to a plain effect there
// (the synchronous tree scan in FormField covers SSR markup).
const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

function hasRenderableContent(content: ReactNode): boolean {
    return content !== null && content !== undefined && content !== "" && content !== false;
}

function mergeIdTokens(...values: Array<string | undefined>): string | undefined {
    const tokens = new Set<string>();
    for (const value of values) {
        if (!value) continue;
        for (const token of value.split(/\s+/)) {
            if (token) tokens.add(token);
        }
    }
    return tokens.size > 0 ? [...tokens].join(" ") : undefined;
}

interface ScannedPartIds {
    label: string[];
    description: string[];
    message: string[];
}

/**
 * Synchronously collect the ids of FormLabel/FormDescription/FormMessage
 * elements in the rendered tree, in any order relative to FormControl.
 * Only fragments and host elements are traversed: they always render their
 * children. Parts hidden inside a custom component are picked up instead by
 * registration (see useRegisterFormFieldPart) once they mount, so a wrapper
 * that drops or conditionally renders its children cannot leave a dangling
 * reference.
 */
function scanFieldParts(
    node: ReactNode,
    defaults: { labelId: string; descriptionId: string; messageId: string },
    invalid: boolean,
    message: ReactNode,
    found: ScannedPartIds,
): void {
    if (Array.isArray(node)) {
        for (const child of node) scanFieldParts(child, defaults, invalid, message, found);
        return;
    }
    if (!isValidElement(node)) return;

    const element = node as ReactElement<Record<string, unknown>>;
    const elementProps = element.props;
    const customId = typeof elementProps.id === "string" ? elementProps.id : undefined;

    if (element.type === FormLabel) {
        found.label.push(customId ?? defaults.labelId);
    } else if (element.type === FormDescription) {
        found.description.push(customId ?? defaults.descriptionId);
    } else if (element.type === FormMessage) {
        // FormMessage only renders when invalid with content; mirror that.
        const content = (elementProps.children as ReactNode) ?? message;
        if (invalid && hasRenderableContent(content)) {
            found.message.push(customId ?? defaults.messageId);
        }
        return;
    } else if (element.type !== Fragment && typeof element.type !== "string") {
        return;
    }

    scanFieldParts(elementProps.children as ReactNode, defaults, invalid, message, found);
}

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "id"> {
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    error?: boolean | string;
}

function FormField({
    id,
    name,
    disabled = false,
    required = false,
    error = false,
    className,
    children,
    ...props
}: FormFieldProps) {
    const generatedId = useId();
    const controlId = id ?? generatedId;
    const labelId = `${controlId}-label`;
    const descriptionId = `${controlId}-description`;
    const messageId = `${controlId}-message`;
    const message = typeof error === "string" ? error : undefined;
    const invalid = Boolean(error);

    const [registered, setRegistered] = useState<
        Record<FormFieldPartKind, Record<string, string>>
    >({ label: {}, description: {}, message: {} });

    const registerPart = useCallback(
        (kind: FormFieldPartKind, token: string, partId: string | null) => {
            setRegistered((previous) => {
                if (partId === null) {
                    if (!(token in previous[kind])) return previous;
                    const nextKind = { ...previous[kind] };
                    delete nextKind[token];
                    return { ...previous, [kind]: nextKind };
                }
                if (previous[kind][token] === partId) return previous;
                return { ...previous, [kind]: { ...previous[kind], [token]: partId } };
            });
        },
        [],
    );

    const scanned: ScannedPartIds = { label: [], description: [], message: [] };
    scanFieldParts(
        children,
        { labelId, descriptionId, messageId },
        invalid,
        message,
        scanned,
    );

    const context: FormFieldContextValue = {
        id: controlId,
        name,
        labelId,
        descriptionId,
        messageId,
        labelIds: [...new Set([...scanned.label, ...Object.values(registered.label)])],
        descriptionIds: [
            ...new Set([...scanned.description, ...Object.values(registered.description)]),
        ],
        messageIds: [...new Set([...scanned.message, ...Object.values(registered.message)])],
        disabled,
        required,
        invalid,
        message,
        registerPart,
    };

    return (
        <FormFieldContext.Provider value={context}>
            <div
                {...props}
                className={[styles.formField, className].filter(Boolean).join(" ")}
                data-slot="form-field"
                data-invalid={invalid ? "true" : undefined}
                data-disabled={disabled ? "true" : undefined}
            >
                {children}
            </div>
        </FormFieldContext.Provider>
    );
}

/**
 * Register a rendered part so FormControl can reference it even when it is
 * nested inside a custom component (where the tree scan cannot see it) or
 * mounts/unmounts after the control. Pass `undefined` when not rendering.
 */
function useRegisterFormFieldPart(
    kind: FormFieldPartKind,
    partId: string | undefined,
): FormFieldContextValue | null {
    const field = useContext(FormFieldContext);
    const token = useId();
    const registerPart = field?.registerPart;

    useIsomorphicLayoutEffect(() => {
        if (!registerPart || !partId) return undefined;
        registerPart(kind, token, partId);
        return () => registerPart(kind, token, null);
    }, [registerPart, kind, token, partId]);

    return field;
}

export type FormLabelProps = LabelHTMLAttributes<HTMLLabelElement>;
function FormLabel({ className, htmlFor, id, onClick, ...props }: FormLabelProps) {
    const field = useContext(FormFieldContext);
    const partId = id ?? field?.labelId;
    useRegisterFormFieldPart("label", field ? partId : undefined);
    const disabled = field?.disabled ?? false;
    return (
        <label
            {...props}
            id={partId}
            htmlFor={htmlFor ?? field?.id}
            aria-disabled={disabled ? true : props["aria-disabled"]}
            onClick={(event) => {
                // A disabled field's label must not activate its control.
                if (disabled) {
                    event.preventDefault();
                    return;
                }
                onClick?.(event);
            }}
            data-slot="form-label"
            data-disabled={disabled ? "true" : undefined}
            className={[styles.formLabel, className].filter(Boolean).join(" ")}
        />
    );
}

export type FormDescriptionProps = HTMLAttributes<HTMLParagraphElement>;
function FormDescription({ id, className, ...props }: FormDescriptionProps) {
    const field = useContext(FormFieldContext);
    const partId = id ?? field?.descriptionId;
    useRegisterFormFieldPart("description", field ? partId : undefined);
    return (
        <p
            {...props}
            id={partId}
            data-slot="form-description"
            className={[styles.formDescription, className].filter(Boolean).join(" ")}
        />
    );
}

export type FormMessageProps = HTMLAttributes<HTMLParagraphElement>;
function FormMessage({ id, className, children, ...props }: FormMessageProps) {
    const field = useContext(FormFieldContext);
    const content = children ?? field?.message;
    const willRender = Boolean(field?.invalid) && hasRenderableContent(content);
    const partId = id ?? field?.messageId;
    useRegisterFormFieldPart("message", willRender ? partId : undefined);
    if (!willRender) return null;

    return (
        <p
            {...props}
            id={partId}
            data-slot="form-message"
            role="alert"
            className={[styles.formMessage, className].filter(Boolean).join(" ")}
        >
            {content}
        </p>
    );
}

export interface FormControlProps {
    children: ReactElement;
}
function FormControl({ children }: FormControlProps) {
    const field = useContext(FormFieldContext);
    if (!field || !isValidElement(children)) return children;

    const control = children as ReactElement<Record<string, unknown>>;
    const childProps = control.props as Record<string, unknown>;
    const existingDescription = typeof childProps["aria-describedby"] === "string"
        ? childProps["aria-describedby"]
        : undefined;
    const existingLabel = typeof childProps["aria-labelledby"] === "string"
        ? childProps["aria-labelledby"]
        : undefined;
    // Only reference label/description/message ids that actually render.
    const labelledBy = mergeIdTokens(existingLabel, ...field.labelIds);
    const describedBy = mergeIdTokens(
        existingDescription,
        ...field.descriptionIds,
        ...field.messageIds,
    );

    return cloneElement(control, {
        id: (childProps.id as string | undefined) ?? field.id,
        name: (childProps.name as string | undefined) ?? field.name,
        disabled: (childProps.disabled as boolean | undefined) ?? field.disabled,
        required: (childProps.required as boolean | undefined) ?? field.required,
        // Field error wins; otherwise preserve the control's own value
        // (including an explicit false / "false" / "grammar" / "spelling").
        "aria-invalid": field.invalid ? true : childProps["aria-invalid"],
        "aria-labelledby": labelledBy,
        "aria-describedby": describedBy,
        "data-slot": childProps["data-slot"] ?? "form-control",
    });
}

FormField.displayName = "FormField";
FormLabel.displayName = "FormLabel";
FormDescription.displayName = "FormDescription";
FormMessage.displayName = "FormMessage";
FormControl.displayName = "FormControl";

export {
    FormField,
    FormLabel,
    FormDescription,
    FormMessage,
    FormControl,
};
