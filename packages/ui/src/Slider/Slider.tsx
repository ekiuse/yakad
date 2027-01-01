"use client";

import {
    forwardRef,
    useEffect,
    useState,
    type ComponentPropsWithoutRef,
    type CSSProperties,
    type ElementRef,
    type PointerEvent as ReactPointerEvent,
} from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import styles from "../FormControls.module.css";

/**
 * Material 3 Expressive slider sizes. Track heights are 16/24/40/56/96px
 * for xs/sm/md/lg/xl; the narrow (4px) handle grows with the track
 * (44/44/52/68/108px) and morphs narrower while pressed/dragged.
 */
export type SliderSize = "xs" | "sm" | "md" | "lg" | "xl";

const sliderSizeClasses: Record<SliderSize, string> = {
    xs: styles.sliderSizeXs,
    sm: styles.sliderSizeSm,
    md: styles.sliderSizeMd,
    lg: styles.sliderSizeLg,
    xl: styles.sliderSizeXl,
};

/** Half the 4px handle plus the 4px gap kept between handle and track. */
const HANDLE_GAP_OFFSET_PX = 6;
/** Cap rendered stop indicators so a tiny step cannot flood the DOM. */
const MAX_STOP_INDICATORS = 101;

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
    /** Expressive track/handle size. Defaults to "md" (40px track). */
    size?: SliderSize;
    /**
     * Show the value indicator bubble above the handle while it is
     * hovered, focused, or dragged. Defaults to true.
     */
    showValueIndicator?: boolean;
};

function isInvalidValue(value: unknown): boolean {
    return value === true || value === "true" || value === "grammar" || value === "spelling";
}

type TrackSegment = {
    key: string;
    active: boolean;
    /** Segment bounds as display percents measured from the track start. */
    start: number;
    end: number;
    /** Whether each bound sits at a track end (rounded) or at a handle. */
    startAtTrackEnd: boolean;
    endAtTrackEnd: boolean;
};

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
            step,
            inverted = false,
            orientation = "horizontal",
            size = "md",
            showValueIndicator = true,
            onPointerDown,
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

        // Index of the thumb being dragged, so its value indicator stays
        // visible and its handle keeps the pressed (narrower) shape even
        // when the pointer started on the track rather than the thumb.
        const [activeThumb, setActiveThumb] = useState<number | null>(null);

        useEffect(() => {
            if (activeThumb === null) return;
            const clear = () => setActiveThumb(null);
            window.addEventListener("pointerup", clear);
            window.addEventListener("pointercancel", clear);
            return () => {
                window.removeEventListener("pointerup", clear);
                window.removeEventListener("pointercancel", clear);
            };
        }, [activeThumb]);

        const handleValueChange = (nextValue: number[]) => {
            if (!isControlled) setUncontrolledValue(nextValue);
            onValueChange?.(nextValue);
        };

        // Percent along the track measured from its start edge (inline-start
        // horizontally, block-end vertically), honoring `inverted`. Logical
        // inset properties below then place segments correctly in RTL too.
        const toDisplayPercent = (item: number): number => {
            const range = max - min;
            const percent = range > 0 ? ((item - min) / range) * 100 : 0;
            const clamped = Math.min(100, Math.max(0, percent));
            return inverted ? 100 - clamped : clamped;
        };
        const displayPercents = currentValue.map(toDisplayPercent);
        const sortedPercents = [...displayPercents].sort((a, b) => a - b);
        const firstPercent = sortedPercents[0] ?? 0;
        const lastPercent = sortedPercents[sortedPercents.length - 1] ?? 0;

        // Expressive track: the active/inactive segments stop 4px short of
        // the handle on both sides instead of running underneath it.
        const segments: TrackSegment[] =
            currentValue.length > 1
                ? [
                      { key: "inactive-start", active: false, start: 0, end: firstPercent, startAtTrackEnd: true, endAtTrackEnd: false },
                      { key: "active", active: true, start: firstPercent, end: lastPercent, startAtTrackEnd: false, endAtTrackEnd: false },
                      { key: "inactive-end", active: false, start: lastPercent, end: 100, startAtTrackEnd: false, endAtTrackEnd: true },
                  ]
                : [
                      { key: "active", active: true, start: 0, end: firstPercent, startAtTrackEnd: true, endAtTrackEnd: false },
                      { key: "inactive-end", active: false, start: firstPercent, end: 100, startAtTrackEnd: false, endAtTrackEnd: true },
                  ];

        const segmentStyle = (segment: TrackSegment): CSSProperties => {
            const startOffset = segment.startAtTrackEnd ? 0 : HANDLE_GAP_OFFSET_PX;
            const endOffset = segment.endAtTrackEnd ? 0 : HANDLE_GAP_OFFSET_PX;
            const startInset = `calc(${segment.start}% + ${startOffset}px)`;
            const endInset = `calc(${100 - segment.end}% + ${endOffset}px)`;
            return orientation === "vertical"
                ? { insetBlockEnd: startInset, insetBlockStart: endInset }
                : { insetInlineStart: startInset, insetInlineEnd: endInset };
        };

        // Stop indicators for discrete sliders: one dot per step (plus the
        // max end when the step does not land on it), skipping the dot a
        // handle currently sits on since it would show through the gap.
        const stopValues: number[] = [];
        if (step !== undefined && step > 0 && max > min) {
            const stepCount = Math.floor((max - min) / step);
            if (stepCount >= 1 && stepCount + 1 <= MAX_STOP_INDICATORS) {
                for (let index = 0; index <= stepCount; index += 1) {
                    stopValues.push(min + index * step);
                }
                if (stopValues[stopValues.length - 1] < max) stopValues.push(max);
            }
        }
        const visibleStops = stopValues
            .map((stopValue) => ({ stopValue, percent: toDisplayPercent(stopValue) }))
            .filter(
                ({ percent }) =>
                    !displayPercents.some((thumbPercent) => Math.abs(thumbPercent - percent) < 0.001),
            );

        const handlePointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
            if (!disabled && currentValue.length > 0) {
                const rect = event.currentTarget.getBoundingClientRect();
                let ratio: number;
                if (orientation === "vertical") {
                    ratio = rect.height > 0 ? 1 - (event.clientY - rect.top) / rect.height : 0;
                } else {
                    ratio = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
                    if (getComputedStyle(event.currentTarget).direction === "rtl") {
                        ratio = 1 - ratio;
                    }
                }
                const pointerPercent = Math.min(100, Math.max(0, ratio * 100));
                let nearest = 0;
                displayPercents.forEach((percent, index) => {
                    if (Math.abs(percent - pointerPercent) < Math.abs(displayPercents[nearest] - pointerPercent)) {
                        nearest = index;
                    }
                });
                setActiveThumb(nearest);
            }
            onPointerDown?.(event);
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
                    step={step}
                    inverted={inverted}
                    orientation={orientation}
                    value={currentValue}
                    onValueChange={handleValueChange}
                    onPointerDown={handlePointerDown}
                    data-slot="slider"
                    data-size={size}
                    data-invalid={invalid ? "true" : undefined}
                    disabled={disabled}
                    className={[
                        styles.sliderRoot,
                        sliderSizeClasses[size],
                        orientation === "vertical" ? styles.sliderVertical : styles.sliderHorizontal,
                        className,
                    ].filter(Boolean).join(" ")}
                >
                    <SliderPrimitive.Track className={styles.sliderTrack}>
                        {segments.map((segment) => (
                            <span
                                key={segment.key}
                                aria-hidden="true"
                                data-start={segment.startAtTrackEnd ? "track" : "handle"}
                                data-end={segment.endAtTrackEnd ? "track" : "handle"}
                                className={[
                                    styles.sliderSegment,
                                    segment.active ? styles.sliderRange : styles.sliderInactiveRange,
                                ].join(" ")}
                                style={segmentStyle(segment)}
                            />
                        ))}
                        {visibleStops.map(({ stopValue, percent }) => {
                            const onActiveTrack =
                                currentValue.length > 1
                                    ? percent > firstPercent && percent < lastPercent
                                    : percent < firstPercent;
                            return (
                                <span
                                    key={stopValue}
                                    aria-hidden="true"
                                    data-slot="slider-stop-indicator"
                                    className={[
                                        styles.sliderStopIndicator,
                                        onActiveTrack
                                            ? styles.sliderStopIndicatorActive
                                            : styles.sliderStopIndicatorInactive,
                                    ].join(" ")}
                                    style={
                                        orientation === "vertical"
                                            ? { insetBlockEnd: `${percent}%` }
                                            : { insetInlineStart: `${percent}%` }
                                    }
                                />
                            );
                        })}
                    </SliderPrimitive.Track>
                    {currentValue.map((item, index) => (
                        <SliderPrimitive.Thumb
                            key={index}
                            {...thumbAriaProps}
                            id={id ? (index === 0 ? id : `${id}-${index + 1}`) : undefined}
                            data-yakad-state=""
                            data-active={activeThumb === index ? "true" : undefined}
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
                        >
                            {showValueIndicator && (
                                <span
                                    aria-hidden="true"
                                    data-slot="slider-value-indicator"
                                    className={styles.sliderValueIndicator}
                                >
                                    {valueFormatter(item, index)}
                                </span>
                            )}
                        </SliderPrimitive.Thumb>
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
