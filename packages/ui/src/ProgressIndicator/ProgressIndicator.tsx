import { forwardRef, type CSSProperties, type HTMLAttributes } from "react";
import { cva } from "class-variance-authority";
import type { ControlSize } from "../variants/scale";
import styles from "./ProgressIndicator.module.css";

const circularProgressVariants = cva(styles.circular, {
    variants: {
        size: {
            extraSmall: styles.extraSmall,
            small: styles.small,
            medium: null,
            large: styles.large,
            extraLarge: styles.extraLarge,
        },
    },
    defaultVariants: {
        size: "medium",
    },
});

export interface ProgressBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
    value?: number;
    max?: number;
    label: string;
}

export interface LinearProgressProps extends ProgressBaseProps {
    buffer?: number;
}

export interface CircularProgressProps extends ProgressBaseProps {
    size?: ControlSize;
}

export interface WavyProgressProps extends ProgressBaseProps {
    amplitude?: number;
}

const WAVE_STEP = 25;
const WAVE_MID = 8;
const WAVE_AMPLITUDE = 6;

/** One seamless sine period every 50 units, ending exactly on `length`. */
function wavePath(length: number): string {
    let path = `M0 ${WAVE_MID} Q ${WAVE_STEP / 2} ${WAVE_MID - WAVE_AMPLITUDE} ${WAVE_STEP} ${WAVE_MID}`;
    for (let x = WAVE_STEP * 2; x <= length; x += WAVE_STEP) path += ` T ${x} ${WAVE_MID}`;
    return path;
}

const WAVE_LOOP = wavePath(400);

function getProgress(value: number | undefined, max: number): number | undefined {
    if (value === undefined) return undefined;
    if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
    return Math.min(100, Math.max(0, (value / max) * 100));
}

const LinearProgress = forwardRef<HTMLDivElement, LinearProgressProps>(
    function LinearProgress(
        {
            value,
            max = 100,
            buffer,
            label,
            className,
            ...props
        },
        ref,
    ) {
        const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
        const progress = getProgress(value, safeMax);
        const bufferProgress = getProgress(buffer, safeMax);
        return (
            <div
                {...props}
                ref={ref}
                className={[styles.linear, className].filter(Boolean).join(" ")}
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={safeMax}
                aria-valuenow={value === undefined ? undefined : Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0}
                data-indeterminate={progress === undefined ? "true" : undefined}
                data-slot="linear-progress"
            >
                {/* Material 3 Expressive: a 4px gap separates the active
                    indicator from the track on both sides, the buffer is
                    drawn as dots over the track, and a 4px stop dot marks
                    the end of the determinate track. The track is two
                    segments so the gap is real empty space (with rounded
                    ends) rather than a painted-over slice. */}
                <span className={`${styles.track} ${styles.trackBefore}`} aria-hidden="true" />
                <span
                    className={`${styles.track} ${styles.trackAfter}`}
                    aria-hidden="true"
                    style={progress === undefined ? undefined : {
                        insetInlineStart: `calc(${progress}% + 4px)`,
                        inlineSize: `max(0px, calc(${100 - progress}% - 4px))`,
                    }}
                />
                {bufferProgress !== undefined ? (
                    <span className={styles.buffer} aria-hidden="true" style={{ inlineSize: `${bufferProgress}%` }} />
                ) : null}
                <span className={styles.indicator} aria-hidden="true" style={progress === undefined ? undefined : { inlineSize: `${progress}%` }} />
                {progress !== undefined ? <span className={styles.stopDot} aria-hidden="true" /> : null}
            </div>
        );
    },
);

LinearProgress.displayName = "LinearProgress";

const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
    function CircularProgress(
        {
            value,
            max = 100,
            label,
            size = "medium",
            className,
            style,
            ...props
        },
        ref,
    ) {
        const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
        const progress = getProgress(value, safeMax);
        const radius = 15;
        const circumference = 2 * Math.PI * radius;
        const offset = progress === undefined ? 0 : circumference * (1 - progress / 100);
        const dash = progress === undefined ? `${circumference * 0.28} ${circumference * 0.72}` : `${circumference}`;
        // Material 3 Expressive: a 4px gap separates the active arc from
        // the track at both ends. The indicator's round caps extend 2px
        // (half the 4px stroke) past its dash, and the track's round caps
        // do the same, so the track dash starts 8px past the indicator
        // dash end and is 16px shorter than the remaining arc. At 0%
        // there is no active arc, so the track is a full circle; once
        // the remaining arc fits inside the gaps the track disappears.
        const activeFraction = progress === undefined ? 0.28 : progress / 100;
        const trackDashLength = circumference * (1 - activeFraction) - 16;
        const showTrack = activeFraction === 0 || trackDashLength > 0;
        const trackDash = activeFraction === 0
            ? `${circumference}`
            : `${Math.max(0, trackDashLength)} ${circumference}`;
        const trackOffset = activeFraction === 0 ? 0 : -(circumference * activeFraction + 8);
        return (
            <div
                {...props}
                ref={ref}
                className={circularProgressVariants({ size, className })}
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={safeMax}
                aria-valuenow={value === undefined ? undefined : Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0}
                data-indeterminate={progress === undefined ? "true" : undefined}
                data-slot="circular-progress"
                style={style}
            >
                <div className={styles.circularSpinner}>
                    <svg viewBox="0 0 40 40" aria-hidden="true">
                        <circle
                            className={styles.circularTrack}
                            cx="20"
                            cy="20"
                            r={radius}
                            strokeWidth="4"
                            strokeDasharray={trackDash}
                            strokeDashoffset={trackOffset}
                            // A zero-length dash with a round cap would
                            // still paint a dot; hide the track instead.
                            style={showTrack ? undefined : { strokeLinecap: "butt", opacity: 0 }}
                        />
                        <circle
                            className={styles.circularIndicator}
                            cx="20"
                            cy="20"
                            r={radius}
                            strokeWidth="4"
                            strokeDasharray={dash}
                            strokeDashoffset={offset}
                            // At 0% the dash is offset by the full
                            // circumference, so no arc is drawn -- but a
                            // round linecap would still paint a dot at
                            // the dash boundary. A butt cap paints
                            // nothing. Inline style, because the
                            // stylesheet's round linecap would win over
                            // the stroke-linecap presentation attribute.
                            style={progress === 0 ? { strokeLinecap: "butt" } : undefined}
                        />
                    </svg>
                </div>
            </div>
        );
    },
);

CircularProgress.displayName = "CircularProgress";

const WavyProgress = forwardRef<HTMLDivElement, WavyProgressProps>(
    function WavyProgress(
        {
            value,
            max = 100,
            label,
            amplitude = 3,
            className,
            style,
            ...props
        },
        ref,
    ) {
        const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
        const progress = getProgress(value, safeMax);
        return (
            <div
                {...props}
                ref={ref}
                className={[styles.wavy, className].filter(Boolean).join(" ")}
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={safeMax}
                aria-valuenow={value === undefined ? undefined : Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0}
                data-indeterminate={progress === undefined ? "true" : undefined}
                data-slot="wavy-progress"
                style={{
                    // Merge, don't replace: the caller's style is kept,
                    // and only the internal progress variables are set
                    // on top of it.
                    ...style,
                    "--yakad-progress": `${progress ?? 100}%`,
                    "--yakad-wave-scale": String(Number.isFinite(amplitude) ? Math.min(1, Math.max(0, amplitude / 6)) : 0.5),
                } as CSSProperties & { "--yakad-progress": string; "--yakad-wave-scale": string }}
            >
                <div className={styles.wavyMotion}>
                    <svg viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true">
                        <path className={styles.wavyTrack} d={WAVE_LOOP} />
                    </svg>
                </div>
                <span className={styles.wavyClip}>
                    <div className={styles.wavyMotion}>
                        <svg viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true">
                            <path className={styles.wavyIndicator} d={WAVE_LOOP} />
                        </svg>
                    </div>
                </span>
            </div>
        );
    },
);

WavyProgress.displayName = "WavyProgress";

const ProgressIndicator = LinearProgress;

export { LinearProgress, CircularProgress, WavyProgress, ProgressIndicator };
