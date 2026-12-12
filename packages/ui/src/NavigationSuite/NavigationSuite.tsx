import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import styles from "./NavigationSuite.module.css";

/**
 * Adaptive navigation. `bar`, `rail`, and `drawer` are the destination slots.
 * `compact`, `medium`, and `expanded` remain as aliases for one major version.
 * `NavigationBar`, `NavigationRail`, and `NavigationDrawer` are the slot contents.
 */
export interface NavigationSuiteProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
    /** Navigation bar, shown for the compact window class. */
    bar?: ReactNode;
    /** Navigation rail, shown from the medium window class until a larger slot is set. */
    rail?: ReactNode;
    /** Navigation drawer or wide destinations, shown from the expanded window class. */
    drawer?: ReactNode;
    /** @deprecated Use `bar`. */
    compact?: ReactNode;
    /** @deprecated Use `rail`. */
    medium?: ReactNode;
    /** @deprecated Use `drawer`. */
    expanded?: ReactNode;
    large?: ReactNode;
    extraLarge?: ReactNode;
}

const NavigationSuite = forwardRef<HTMLDivElement, NavigationSuiteProps>(
    function NavigationSuite(
        {
            bar,
            rail,
            drawer,
            compact,
            medium,
            expanded,
            large,
            extraLarge,
            className,
            ...props
        },
        ref,
    ) {
        const compactSlot = bar ?? compact;
        const mediumSlot = rail ?? medium;
        const expandedSlot = drawer ?? expanded;

        return (
            <div
                {...props}
                ref={ref}
                data-slot="navigation-suite"
                data-has-medium={mediumSlot !== undefined ? "true" : "false"}
                data-has-expanded={expandedSlot !== undefined ? "true" : "false"}
                data-has-large={large !== undefined ? "true" : "false"}
                data-has-extra-large={extraLarge !== undefined ? "true" : "false"}
                className={[styles.root, className].filter(Boolean).join(" ")}
            >
                {compactSlot !== undefined && (
                    <div className={styles.compact} data-window-size="compact" data-navigation-slot="bar">
                        {compactSlot}
                    </div>
                )}
                {mediumSlot !== undefined && (
                    <div className={styles.medium} data-window-size="medium" data-navigation-slot="rail">
                        {mediumSlot}
                    </div>
                )}
                {expandedSlot !== undefined && (
                    <div className={styles.expanded} data-window-size="expanded" data-navigation-slot="drawer">
                        {expandedSlot}
                    </div>
                )}
                {large !== undefined && <div className={styles.large} data-window-size="large">{large}</div>}
                {extraLarge !== undefined && <div className={styles.extraLarge} data-window-size="extra-large">{extraLarge}</div>}
            </div>
        );
    },
);

NavigationSuite.displayName = "NavigationSuite";

export { NavigationSuite };
