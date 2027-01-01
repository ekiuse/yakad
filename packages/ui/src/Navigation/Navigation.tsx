"use client";


import {
    forwardRef,
    type ComponentPropsWithoutRef,
    type ReactNode,
} from "react";
import { cva, type VariantProps } from "class-variance-authority";
import styles from "./NavigationBar.module.css";

const navigationBarVariants = cva(styles.root, {
    variants: {
        orientation: {
            horizontal: styles.horizontal,
            vertical: styles.vertical,
        },
    },
    defaultVariants: {
        orientation: "horizontal",
    },
});

type NavigationBarOrientation = "horizontal" | "vertical";

/**
 * M3 Expressive navigation-bar heights: `short` is the 64dp default and
 * `tall` is the 80dp variant. The former 56dp short bar no longer exists.
 */
type NavigationBarSize = "short" | "tall";

export type NavigationBarProps = Omit<
    ComponentPropsWithoutRef<"nav">,
    "children"
> &
    Omit<VariantProps<typeof navigationBarVariants>, "orientation"> & {
        orientation?: NavigationBarOrientation;
        /** Bar height: `short` (64dp, default) or `tall` (80dp). */
        size?: NavigationBarSize;
        /** Alias for `size`; `size` wins when both are supplied. */
        variant?: NavigationBarSize;
        labelVisibility?: "always" | "selected" | "never";
        itemLayout?: "vertical" | "horizontal";
        /** @deprecated Use `size`. Kept so existing `data-size` markup keeps working. */
        "data-size"?: string;
        children: ReactNode;
    };

/** Compact destinations. Render this in `NavigationSuite`'s `bar` slot. */
const NavigationBar = forwardRef<HTMLElement, NavigationBarProps>(
    (
        {
            orientation = "horizontal",
            size,
            variant,
            labelVisibility = "always",
            itemLayout = "vertical",
            className,
            children,
            "data-size": dataSize,
            ...props
        },
        ref
    ) => {
        const resolvedSize: NavigationBarSize =
            size ??
            variant ??
            (dataSize === "tall" ? "tall" : "short");
        return (
            <nav
                {...props}
                ref={ref}
                data-orientation={orientation}
                data-size={resolvedSize}
                data-variant={resolvedSize}
                data-item-layout={itemLayout}
                data-label-visibility={labelVisibility}
                className={navigationBarVariants({
                    orientation,
                    className,
                })}
            >
                {children}
            </nav>
        );
    }
);

NavigationBar.displayName = "NavigationBar";

/**
 * @deprecated Use `<NavigationBar size="short" />` (the default). This alias
 * is kept for compatibility and now renders the 64dp M3 Expressive short
 * bar; the former 56dp height has been removed.
 */
const ShortNavigationBar = forwardRef<HTMLElement, NavigationBarProps>(
    function ShortNavigationBar({ labelVisibility = "selected", ...props }, ref) {
        return <NavigationBar {...props} ref={ref} size="short" labelVisibility={labelVisibility} />;
    },
);

ShortNavigationBar.displayName = "ShortNavigationBar";

export type NavigationBarListProps =
    ComponentPropsWithoutRef<"ul">;

const NavigationBarList = forwardRef<
    HTMLUListElement,
    NavigationBarListProps
>(({ className, children, ...props }, ref) => {
    return (
        <ul
            {...props}
            ref={ref}
            className={[
                styles.list,
                className,
            ].filter(Boolean).join(" ")}
        >
            {children}
        </ul>
    );
});

NavigationBarList.displayName = "NavigationBarList";

export interface NavigationBarItemProps
    extends Omit<ComponentPropsWithoutRef<"a">, "children"> {
    icon: ReactNode;
    label: ReactNode;
    active?: boolean;
}

const NavigationBarItem = forwardRef<
    HTMLAnchorElement,
    NavigationBarItemProps
>(
    (
        {
            icon,
            label,
            active = false,
            className,
            ...props
        },
        ref
    ) => {
        return (
            <li className={styles.listItem}>
                <a
                    {...props}
                    ref={ref}
                    aria-current={active ? "page" : undefined}
                    data-active={active ? "true" : "false"}
                    className={[
                        styles.item,
                        className,
                    ].filter(Boolean).join(" ")}
                >
                    <span className={styles.iconSlot}>
                        <span
                            className={styles.activeIndicator}
                            aria-hidden="true"
                        >
                            <span className={styles.stateLayer} />
                        </span>

                        <span className={styles.icon}>
                            {icon}
                        </span>
                    </span>

                    <span className={styles.label}>
                        {label}
                    </span>
                </a>
            </li>
        );
    }
);

NavigationBarItem.displayName = "NavigationBarItem";

export {
    NavigationBar,
    ShortNavigationBar,
    NavigationBarList,
    NavigationBarItem,
    navigationBarVariants,
};

export type {
    NavigationBarOrientation,
    NavigationBarSize,
};
