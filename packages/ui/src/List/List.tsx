import {
    forwardRef,
    type ButtonHTMLAttributes,
    type HTMLAttributes,
    type ReactNode,
} from "react";
import { cva } from "class-variance-authority";
import styles from "./List.module.css";

const listVariants = cva(styles.root, {
    variants: {
        density: {
            compact: styles.compact,
            comfortable: styles.comfortable,
            spacious: styles.spacious,
        },
        dividers: {
            true: styles.dividers,
            false: null,
        },
    },
    defaultVariants: {
        density: "comfortable",
        dividers: false,
    },
});

export interface ListProps extends HTMLAttributes<HTMLElement> {
    ordered?: boolean;
    dividers?: boolean;
    density?: "comfortable" | "compact" | "spacious";
    label?: string;
}

export const List = forwardRef<HTMLElement, ListProps>(
    function List({ ordered = false, dividers = false, density = "comfortable", label, className, ...props }, ref) {
        const Element = ordered ? "ol" : "ul";
        return (
            <Element
                {...props}
                ref={ref as never}
                aria-label={label ?? props["aria-label"]}
                className={listVariants({ density, dividers, className })}
                data-slot="list"
            />
        );
    },
);

export interface ListItemProps extends Omit<HTMLAttributes<HTMLLIElement>, "onClick"> {
    headline?: ReactNode;
    supporting?: ReactNode;
    overline?: ReactNode;
    leading?: ReactNode;
    trailing?: ReactNode;
    href?: string;
    onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
    disabled?: boolean;
    /** Visual selected state only; it does not imply toggle or current-page semantics. */
    selected?: boolean;
    /**
     * Renders a real focusable/clickable element even without `href`/`onClick`
     * (a `<button type="button">`). Defaults to true when either is set.
     */
    interactive?: boolean;
    /**
     * Opt in to toggle-button semantics: emits `aria-pressed={selected}` on the
     * button. Plain action items never emit `aria-pressed`. Ignored with `href`
     * (links cannot be toggle buttons); an explicit `aria-pressed` prop also opts in.
     */
    toggle?: boolean;
    /**
     * Marks the item as the current one in a navigation set, emitting
     * `aria-current` (`true` becomes `"page"`). Never inferred from `selected`;
     * an explicit `aria-current` prop is honoured the same way.
     */
    current?: boolean | HTMLAttributes<HTMLElement>["aria-current"];
}

export const ListItem = forwardRef<HTMLLIElement, ListItemProps>(
    function ListItem(
        {
            headline,
            supporting,
            overline,
            leading,
            trailing,
            href,
            onClick,
            disabled = false,
            selected = false,
            interactive = Boolean(href || onClick),
            toggle = false,
            current,
            className,
            children,
            "aria-pressed": ariaPressed,
            "aria-current": ariaCurrent,
            ...props
        },
        ref,
    ) {
        const isInteractive = Boolean(href || onClick || interactive);
        // aria-pressed is only for toggle items; aria-current only when the
        // caller explicitly marks this item current. `selected` alone is visual.
        const pressed = toggle ? selected : ariaPressed;
        const currentValue =
            current === true ? "page" : current ? current : ariaCurrent;
        const content = (
            <>
                {leading ? <span className={styles.leading} data-slot="list-item-leading">{leading}</span> : null}
                <span className={styles.content}>
                    {overline ? <span className={styles.overline}>{overline}</span> : null}
                    {headline ? <span className={styles.headline}>{headline}</span> : null}
                    {supporting ? <span className={styles.supporting}>{supporting}</span> : null}
                    {children ? <span className={styles.body}>{children}</span> : null}
                </span>
                {trailing ? <span className={styles.trailing} data-slot="list-item-trailing">{trailing}</span> : null}
            </>
        );

        return (
            <li
                {...props}
                ref={ref}
                className={[styles.item, className].filter(Boolean).join(" ")}
                data-selected={selected ? "true" : undefined}
                data-disabled={disabled ? "true" : undefined}
                data-interactive={isInteractive ? "true" : undefined}
                data-slot="list-item"
                aria-pressed={isInteractive ? undefined : ariaPressed}
                aria-current={isInteractive ? undefined : currentValue}
            >
                {href ? (
                    <a
                        data-yakad-state=""
                        className={styles.interactive}
                        href={href}
                        aria-current={currentValue}
                        aria-disabled={disabled || undefined}
                        tabIndex={disabled ? -1 : undefined}
                        onClick={(event) => {
                            if (disabled) {
                                event.preventDefault();
                                return;
                            }
                            onClick?.(event as never);
                        }}
                    >
                        {content}
                    </a>
                ) : isInteractive ? (
                    <button
                        data-yakad-state=""
                        className={styles.interactive}
                        type="button"
                        onClick={onClick}
                        disabled={disabled}
                        aria-pressed={pressed}
                        aria-current={currentValue}
                    >
                        {content}
                    </button>
                ) : (
                    <div className={styles.static}>{content}</div>
                )}
            </li>
        );
    },
);

List.displayName = "List";
ListItem.displayName = "ListItem";
