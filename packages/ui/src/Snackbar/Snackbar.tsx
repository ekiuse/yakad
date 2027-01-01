"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { cva } from "class-variance-authority";
import styles from "./Snackbar.module.css";

const snackbarVariants = cva(styles.snackbar, {
    variants: {
        variant: {
            standard: null,
            success: null,
            warning: null,
            error: null,
        },
    },
    defaultVariants: {
        variant: "standard",
    },
});

/**
 * Snackbar stays on the inverse-surface color roles.
 * `success` and `warning` only choose an icon. They do not introduce color
 * roles and are deprecated in favor of putting the outcome in `message`.
 */
export type SnackbarVariant = "standard" | "success" | "warning" | "error";

export interface SnackbarAction {
    label: string;
    onAction: () => void;
}

export interface SnackbarOptions {
    message: ReactNode;
    action?: SnackbarAction;
    duration?: number;
    variant?: SnackbarVariant;
}

interface SnackbarEntry extends SnackbarOptions {
    id: string;
}

interface SnackbarContextValue {
    enqueueSnackbar: (options: SnackbarOptions) => string;
    dismissSnackbar: (id: string) => void;
    clearSnackbars: () => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

function SnackbarGlyph({ variant }: { variant: SnackbarVariant }) {
    if (variant === "standard") return null;

    return (
        <span className={styles.icon} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
                {variant === "success" ? (
                    <path d="M6 12.5 10 16.5 18 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                ) : null}
                {variant === "warning" ? (
                    <>
                        <path d="M12 4.5 21 20H3L12 4.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                        <path d="M12 10v4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        <path d="M12 17.5v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </>
                ) : null}
                {variant === "error" ? (
                    <>
                        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
                        <path d="M12 8v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        <path d="M12 16.5v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </>
                ) : null}
            </svg>
        </span>
    );
}

function SnackbarItem({
    entry,
    onDismiss,
}: {
    entry: SnackbarEntry;
    onDismiss: (id: string) => void;
}) {
    // Hover and focus pause independently: leaving with the pointer must not
    // resume the timer while focus is still inside (and vice versa).
    const [hoverPaused, setHoverPaused] = useState(false);
    const [focusPaused, setFocusPaused] = useState(false);
    const paused = hoverPaused || focusPaused;
    const duration = entry.duration === 0
        ? 0
        : Math.max(1000, entry.duration ?? 5000);
    // Time left before auto-dismiss. Pausing banks the elapsed time so
    // resuming continues with the remainder instead of the full duration.
    const remainingRef = useRef(duration);

    useEffect(() => {
        remainingRef.current = duration;
    }, [entry.id, duration]);

    useEffect(() => {
        if (paused || duration === 0) return;
        const startedAt = Date.now();
        const timeout = setTimeout(() => onDismiss(entry.id), remainingRef.current);
        return () => {
            clearTimeout(timeout);
            remainingRef.current = Math.max(
                0,
                remainingRef.current - (Date.now() - startedAt),
            );
        };
    }, [entry.id, duration, onDismiss, paused]);

    // Only unpause when the pointer/focus truly leaves the snackbar, not
    // when it moves between descendants (e.g. action -> dismiss button).
    const leavesSnackbar = (event: { currentTarget: HTMLElement; relatedTarget: EventTarget | null }) =>
        !(event.relatedTarget instanceof Node
            && event.currentTarget.contains(event.relatedTarget));

    return (
        <div
            className={snackbarVariants({ variant: entry.variant ?? "standard" })}
            data-slot="snackbar"
            role={entry.variant === "error" ? "alert" : "status"}
            onMouseEnter={() => setHoverPaused(true)}
            onMouseLeave={(event) => {
                if (leavesSnackbar(event)) setHoverPaused(false);
            }}
            onFocus={() => setFocusPaused(true)}
            onBlur={(event) => {
                if (leavesSnackbar(event)) setFocusPaused(false);
            }}
        >
            <SnackbarGlyph variant={entry.variant ?? "standard"} />
            <span className={styles.message}>{entry.message}</span>
            {entry.action ? (
                <button
                    className={styles.action}
                    type="button"
                    onClick={() => {
                        entry.action?.onAction();
                        onDismiss(entry.id);
                    }}
                >
                    {entry.action.label}
                </button>
            ) : null}
            <button
                className={styles.dismiss}
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(entry.id)}
            >
                <span aria-hidden="true">×</span>
            </button>
        </div>
    );
}

export interface SnackbarProviderProps {
    children: ReactNode;
    maxVisible?: number;
    defaultDuration?: number;
}

export function SnackbarProvider({
    children,
    maxVisible = 1,
    defaultDuration = 5000,
}: SnackbarProviderProps) {
    const [entries, setEntries] = useState<SnackbarEntry[]>([]);
    const idPrefix = useId();
    const sequence = useRef(0);

    const dismissSnackbar = useCallback((id: string) => {
        setEntries((current) => current.filter((entry) => entry.id !== id));
    }, []);

    const enqueueSnackbar = useCallback((options: SnackbarOptions) => {
        const id = `yakad-snackbar-${idPrefix}-${++sequence.current}`;
        setEntries((current) => [
            ...current,
            {
                ...options,
                duration: options.duration ?? defaultDuration,
                id,
            },
        ]);
        return id;
    }, [defaultDuration, idPrefix]);

    const clearSnackbars = useCallback(() => setEntries([]), []);

    const context = useMemo(
        () => ({ enqueueSnackbar, dismissSnackbar, clearSnackbars }),
        [enqueueSnackbar, dismissSnackbar, clearSnackbars],
    );

    return (
        <SnackbarContext.Provider value={context}>
            {children}
            <div className={styles.viewport} data-slot="snackbar-viewport" role="region" aria-label="Notifications">
                {entries.slice(0, Math.max(1, maxVisible)).map((entry) => (
                    <SnackbarItem key={entry.id} entry={entry} onDismiss={dismissSnackbar} />
                ))}
            </div>
        </SnackbarContext.Provider>
    );
}

export function useSnackbar(): SnackbarContextValue {
    const context = useContext(SnackbarContext);
    if (!context) {
        throw new Error("useSnackbar must be used within <SnackbarProvider>");
    }
    return context;
}

export interface SnackbarProps extends Omit<SnackbarOptions, "duration"> {
    onDismiss?: () => void;
}

export function Snackbar({
    message,
    action,
    variant = "standard",
    onDismiss,
}: SnackbarProps) {
    return (
        <div className={snackbarVariants({ variant })} data-slot="snackbar" role={variant === "error" ? "alert" : "status"}>
            <SnackbarGlyph variant={variant} />
            <span className={styles.message}>{message}</span>
            {action ? (
                <button
                    className={styles.action}
                    type="button"
                    onClick={() => {
                        action.onAction();
                        onDismiss?.();
                    }}
                >
                    {action.label}
                </button>
            ) : null}
            {onDismiss ? (
                <button className={styles.dismiss} type="button" aria-label="Dismiss notification" onClick={onDismiss}>
                    <span aria-hidden="true">×</span>
                </button>
            ) : null}
        </div>
    );
}
