"use client";

import {
    forwardRef,
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    type CSSProperties,
    type KeyboardEvent,
    type ReactNode,
} from "react";
import {
    FloatingActionButton,
    type FloatingActionButtonSize,
    type FloatingActionButtonVariant,
} from "./FloatingActionButton";
import styles from "../ActionControls.module.css";

/**
 * Legacy aliases: `FabMenu*` remains the generic Radix dropdown menu so
 * existing compositions keep working unchanged. The Material 3
 * Expressive FAB-menu pattern is `FloatingActionButtonMenu` below.
 */
export {
    Menu as FabMenu,
    MenuTrigger as FabMenuTrigger,
    MenuContent as FabMenuContent,
    MenuItem as FabMenuItem,
    MenuSeparator as FabMenuSeparator,
} from "../Menu/Menu";

export type {
    MenuProps as FabMenuProps,
    MenuTriggerProps as FabMenuTriggerProps,
    MenuContentProps as FabMenuContentProps,
    MenuItemProps as FabMenuItemProps,
    MenuSeparatorProps as FabMenuSeparatorProps,
} from "../Menu/Menu";

export interface FabMenuAction {
    /** Stable key; falls back to the item index. */
    id?: string;
    label: ReactNode;
    icon?: ReactNode;
    disabled?: boolean;
    onSelect?: () => void;
}

export interface FloatingActionButtonMenuProps {
    /** Pill actions stacked above the toggle, first item on top. */
    items: FabMenuAction[];
    /** Icon shown on the closed toggle FAB (typically `add`). */
    icon: ReactNode;
    /** Icon the toggle morphs to while open. Defaults to a close (×) glyph. */
    closeIcon?: ReactNode;
    /** Accessible name of the toggle while closed. */
    "aria-label": string;
    /** Accessible name of the toggle while open. Defaults to "Close menu". */
    closeLabel?: string;
    /** Accessible name of the menu itself. */
    menuLabel?: string;
    variant?: FloatingActionButtonVariant;
    size?: FloatingActionButtonSize;
    /** Which inline edge the pill stack aligns to. Defaults to `end`. */
    align?: "start" | "end";
    /** Dim the page behind the open menu; clicking the scrim closes it. */
    scrim?: boolean;
    disabled?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
}

function CloseIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
            <path
                d="m6 6 12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    );
}

/**
 * Material 3 Expressive FAB menu: a toggle FAB whose icon morphs to a
 * close glyph while pill-shaped label+icon actions spring in, stacked
 * above it (nearest action first). Escape and outside pointer-down
 * close it; opening moves focus to the first enabled action, arrow
 * keys move between actions, and closing returns focus to the toggle.
 */
const FloatingActionButtonMenu = forwardRef<HTMLDivElement, FloatingActionButtonMenuProps>(
    function FloatingActionButtonMenu(
        {
            items,
            icon,
            closeIcon,
            "aria-label": ariaLabel,
            closeLabel = "Close menu",
            menuLabel,
            variant = "primary",
            size = "regular",
            align = "end",
            scrim = false,
            disabled = false,
            open,
            defaultOpen = false,
            onOpenChange,
            className,
        },
        ref,
    ) {
        const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
        const isOpen = open ?? uncontrolledOpen;
        const menuId = useId();
        const rootRef = useRef<HTMLDivElement | null>(null);
        const toggleRef = useRef<HTMLButtonElement | null>(null);
        const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
        const wasOpenRef = useRef(isOpen);

        const setOpen = useCallback(
            (nextOpen: boolean) => {
                setUncontrolledOpen(nextOpen);
                onOpenChange?.(nextOpen);
            },
            [onOpenChange],
        );

        const closeAndRefocus = useCallback(() => {
            setOpen(false);
            toggleRef.current?.focus();
        }, [setOpen]);

        // Focus the first enabled action when the menu opens (but not on
        // mount with defaultOpen, where stealing focus would surprise).
        useEffect(() => {
            if (isOpen && !wasOpenRef.current) {
                const firstEnabled = items.findIndex((item) => !item.disabled);
                if (firstEnabled >= 0) itemRefs.current[firstEnabled]?.focus();
            }
            wasOpenRef.current = isOpen;
        }, [isOpen, items]);

        // Outside pointer-down closes; the scrim (when enabled) is inside
        // the root, so it handles its own click below.
        useEffect(() => {
            if (!isOpen) return;
            const onPointerDown = (event: PointerEvent) => {
                if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                    setOpen(false);
                }
            };
            document.addEventListener("pointerdown", onPointerDown);
            return () => document.removeEventListener("pointerdown", onPointerDown);
        }, [isOpen, setOpen]);

        const enabledIndexes = () =>
            items
                .map((item, itemIndex) => (item.disabled ? -1 : itemIndex))
                .filter((itemIndex) => itemIndex >= 0);

        const focusItemAt = (position: number) => {
            const enabled = enabledIndexes();
            if (enabled.length === 0) return;
            const wrapped = enabled[(position + enabled.length) % enabled.length];
            itemRefs.current[wrapped]?.focus();
        };

        const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
            if (!isOpen) return;
            const enabled = enabledIndexes();
            const currentItem = itemRefs.current.findIndex(
                (element) => element === document.activeElement,
            );
            const currentPosition = enabled.indexOf(currentItem);
            switch (event.key) {
                case "Escape":
                    event.preventDefault();
                    closeAndRefocus();
                    break;
                case "ArrowDown":
                    event.preventDefault();
                    focusItemAt(currentPosition + 1);
                    break;
                case "ArrowUp":
                    event.preventDefault();
                    focusItemAt(currentPosition < 0 ? -1 : currentPosition - 1);
                    break;
                case "Home":
                    event.preventDefault();
                    focusItemAt(0);
                    break;
                case "End":
                    event.preventDefault();
                    focusItemAt(enabled.length - 1);
                    break;
                case "Tab":
                    // Let focus travel on naturally, but don't leave an
                    // open menu behind it.
                    setOpen(false);
                    break;
            }
        };

        return (
            <div
                ref={(node) => {
                    rootRef.current = node;
                    if (typeof ref === "function") ref(node);
                    else if (ref) ref.current = node;
                }}
                className={[styles.fabMenu, className].filter(Boolean).join(" ")}
                data-slot="fab-menu"
                data-state={isOpen ? "open" : "closed"}
                data-align={align}
                onKeyDown={handleKeyDown}
            >
                {scrim && isOpen && (
                    <div
                        className={styles.fabMenuScrim}
                        data-slot="fab-menu-scrim"
                        aria-hidden="true"
                        onClick={() => setOpen(false)}
                    />
                )}
                <div
                    id={menuId}
                    role="menu"
                    aria-label={menuLabel ?? ariaLabel}
                    aria-hidden={!isOpen}
                    className={styles.fabMenuItems}
                    data-state={isOpen ? "open" : "closed"}
                >
                    {items.map((item, index) => (
                        <button
                            key={item.id ?? index}
                            ref={(node) => {
                                itemRefs.current[index] = node;
                            }}
                            type="button"
                            role="menuitem"
                            className={styles.fabMenuItem}
                            data-slot="fab-menu-item"
                            disabled={item.disabled}
                            tabIndex={isOpen && !item.disabled ? 0 : -1}
                            style={
                                {
                                    // Nearest the FAB springs in first.
                                    "--fab-menu-item-delay": `${(items.length - 1 - index) * 40}ms`,
                                } as CSSProperties
                            }
                            onClick={() => {
                                item.onSelect?.();
                                closeAndRefocus();
                            }}
                        >
                            <span className={styles.fabMenuItemLabel}>{item.label}</span>
                            {item.icon && (
                                <span className={styles.fabMenuItemIcon} aria-hidden="true">
                                    {item.icon}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
                <FloatingActionButton
                    ref={toggleRef}
                    variant={variant}
                    size={size}
                    disabled={disabled}
                    aria-label={isOpen ? closeLabel : ariaLabel}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    aria-controls={menuId}
                    data-state={isOpen ? "open" : "closed"}
                    className={styles.fabMenuToggle}
                    onClick={() => setOpen(!isOpen)}
                >
                    <span className={styles.fabMenuToggleIcons} aria-hidden="true">
                        <span className={styles.fabMenuToggleIcon}>{icon}</span>
                        <span className={styles.fabMenuToggleCloseIcon}>
                            {closeIcon ?? <CloseIcon />}
                        </span>
                    </span>
                </FloatingActionButton>
            </div>
        );
    },
);

FloatingActionButtonMenu.displayName = "FloatingActionButtonMenu";

/** Alias matching the legacy `FabMenu*` naming. */
const FabMenuRoot = FloatingActionButtonMenu;

export { FloatingActionButtonMenu, FabMenuRoot };
