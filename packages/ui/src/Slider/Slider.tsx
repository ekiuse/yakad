"use client";

import {
    forwardRef,
    useState,
    type ComponentPropsWithoutRef,
    type ElementRef,
} from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import styles from "../FormControls.module.css";

export type SliderProps = Omit<
    ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
    "asChild" | "children" | "className"
> & {
    label?: string;
    showValue?: boolean;
    valueFormatter?: (value: number, index: number) => string;
    className?: string;
    error?: boolean;
    name?: string;
    required?: boolean;
};

function isInvalidValue(value: unknown): boolean {
    return value === true || value === "true" || value === "grammar" || value === "spelling";
}

const Slider = forwardRef<ElementRef<typeof SliderPrimitive.Root>, SliderProps>(
    function Slider(props, ref) {
        const {
            label,
            error = false,
            name,
            required = false,
            disabled = false,
            showValue = false,
            valueFormatter = (value) => String(value),
            value,
            defaultValue,
            onValueChange,
            min = 0,
            max = 100,
            orientation = "horizontal",
            className,
            id,
            "aria-label": ariaLabel,
            "aria-labelledby": ariaLabelledBy,
            "aria-describedby": ariaDescribedBy,
            "aria-invalid": ariaInvalid,
            "aria-required": ariaRequired,
            ...restProps
        } = props;

        // Controlled-ness is decided by the presence of `value`, not by its
        // current contents: a controlled slider whose value is (temporarily)
        // undefined must not fall back to stale internal state.
        const isControlled = "value" in props;
        const [uncontrolledValue, setUncontrolledValue] = useState<number[]>(
            defaultValue ?? [min],
        );
        const currentValue = isControlled
            ? (value ?? defaultValue ?? [min])
            : uncontrolledValue;

        const handleValueChange = (nextValue: number[]) => {
            if (!isControlled) setUncontrolledValue(nextValue);
            onValueChange?.(nextValue);
        };

        // The Root is a plain container; the Thumb carries role="slider".
        // Route id and every aria-* prop to the Thumb(s) instead of leaving
        // them duplicated on / stranded at the Root.
        const rootProps: Record<string, unknown> = {};
        const thumbAriaProps: Record<string, unknown> = {};
        for (const [key, propValue] of Object.entries(restProps)) {
            if (key.startsWith("aria-")) thumbAriaProps[key] = propValue;
            else rootProps[key] = propValue;
        }

        const accessibleLabel = label ?? ariaLabel;
        const invalid = error || isInvalidValue(ariaInvalid);
        // `error`/`required` win when set; otherwise preserve the caller's
        // aria-invalid/aria-required, including an explicit false.
        const thumbAriaInvalid = error ? true : ariaInvalid;
        const thumbAriaRequired = required ? true : ariaRequired;

        return (
            <div className={styles.sliderField} data-slot="slider-field">
                {(label || showValue) && (
                    <div className={styles.sliderLabelRow}>
                        {label && <span>{label}</span>}
                        {showValue && (
                            <output className={styles.sliderValue}>
                                {currentValue.map((item, index) => valueFormatter(item, index)).join(" – ")}
                            </output>
                        )}
                    </div>
                )}
                <SliderPrimitive.Root
                    {...rootProps}
                    ref={ref}
                    min={min}
                    max={max}
                    orientation={orientation}
                    value={currentValue}
                    onValueChange={handleValueChange}
                    data-slot="slider"
                    data-invalid={invalid ? "true" : undefined}
                    disabled={disabled}
                    className={[
                        styles.sliderRoot,
                        orientation === "vertical" ? styles.sliderVertical : styles.sliderHorizontal,
                        className,
                    ].filter(Boolean).join(" ")}
                >
                    <SliderPrimitive.Track className={styles.sliderTrack}>
                        <SliderPrimitive.Range className={styles.sliderRange} />
                    </SliderPrimitive.Track>
                    {currentValue.map((_, index) => (
                        <SliderPrimitive.Thumb
                            key={index}
                            {...thumbAriaProps}
                            id={id ? (index === 0 ? id : `${id}-${index + 1}`) : undefined}
                            data-yakad-state=""
                            className={styles.sliderThumb}
                            aria-label={
                                // aria-labelledby already names the thumb; do
                                // not also emit a competing aria-label.
                                ariaLabelledBy
                                    ? undefined
                                    : accessibleLabel
                                      ? currentValue.length > 1
                                          ? `${accessibleLabel} ${index + 1}`
                                          : accessibleLabel
                                      : undefined
                            }
                            aria-labelledby={ariaLabelledBy}
                            aria-describedby={ariaDescribedBy}
                            aria-invalid={thumbAriaInvalid}
                            aria-required={thumbAriaRequired}
                        />
                    ))}
                </SliderPrimitive.Root>
                {name && currentValue.map((item, index) => (
                    <input key={`${name}-${index}`} type="hidden" name={name} value={item} disabled={disabled} data-slot="slider-value-input" />
                ))}
            </div>
        );
    },
);

Slider.displayName = "Slider";

export { Slider };
