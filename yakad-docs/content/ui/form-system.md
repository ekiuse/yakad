# YAKAD Form & Selection System

Phase 5 introduces a consistent Material 3 Expressive form and selection layer.
The components use YAKAD CSS Modules and generated `--md-comp-form-*` tokens;
consumers do not need to add HTML wrappers, utility classes, or inline styles.

## Components

- `FormField`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`
- `Switch`
- `Slider`
- `Chip`, `ChipGroup`
- `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `SelectLabel`, `SelectGroup`, `SelectSeparator`
- `SearchBar`
- `Autocomplete`
- `TextArea`
- `DatePicker`
- `TimePicker`

## Examples

```tsx
import { Input, TextArea } from "@yakad/ui";
import {
    FormField,
    FormLabel,
    FormControl,
    FormDescription,
    FormMessage,
    Switch,
    Slider,
    Chip,
    ChipGroup,
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    SearchBar,
    Autocomplete,
    DatePicker,
    TimePicker,
} from "@yakad/ui/client";

export function PreferencesForm() {
    return (
        <FormField name="displayName" required error="This field is required">
            <FormLabel>Display name</FormLabel>
            <FormControl>
                <Input placeholder="Your name" />
            </FormControl>
            <FormDescription>This name is visible to other people.</FormDescription>
            <FormMessage />
        </FormField>
    );
}
```

```tsx
<Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enable notifications" />
<Slider label="Volume" min={0} max={100} value={[volume]} onValueChange={([next]) => setVolume(next)} showValue />

<ChipGroup label="Filters">
    <Chip variant="filter" selected={active} onSelectedChange={setActive}>Favorites</Chip>
    <Chip variant="assist">Explore</Chip>
</ChipGroup>

<Select value={country} onValueChange={setCountry}>
    <SelectTrigger><SelectValue placeholder="Choose a country" /></SelectTrigger>
    <SelectContent>
        <SelectItem value="de">Germany</SelectItem>
        <SelectItem value="fr">France</SelectItem>
    </SelectContent>
</Select>

<SearchBar value={query} onValueChange={setQuery} label="Search products" />
<Autocomplete options={options} value={country} onValueChange={setCountry} label="Country" />
<TextArea rows={4} placeholder="Write a message" />
<DatePicker value={date} onValueChange={setDate} label="Date" locale="en-GB" />
<TimePicker value={time} onValueChange={setTime} label="Time" format="24h" />
<TimePicker value={time} onValueChange={setTime} label="Time" mode="input" />
```

## Text field variants

`TextField`, `TextArea`, `Select`, and `Autocomplete` share the M3 text-field
variants: `variant="filled"` (surface-container-highest with a bottom
indicator) and `variant="outlined"` (transparent container, outline border).
Defaults preserve each component's previous look — `TextField`/`TextArea`
default to `filled`, `Select`/`Autocomplete` to `outlined`. They share the
floating `label`, `supportingText` (replaced by `errorText` while in error),
`error`, and `leadingIcon`/`trailingIcon` slots; `TextField` also accepts
`prefix`/`suffix`. On `Select` these props may be set on `Select` itself and
are forwarded to `SelectTrigger` (trigger props win, ARIA id references
merge), which is how `FormControl` wiring reaches the combobox button.
Typing in `Autocomplete` away from the selected option's label clears the
selection: `onValueChange(undefined)` fires and the hidden `name` input no
longer submits the stale value.

## Slider and Switch

`Slider` takes an expressive `size`: `xs`/`sm`/`md`/`lg`/`xl` with track
heights 16/24/40/56/96px (`md` is the default); the narrow handle grows with
the track and morphs narrower while pressed or dragged. The value indicator
bubble above the handle shows on hover, focus, and drag by default —
`showValueIndicator={false}` hides it, `valueFormatter` formats its text,
and `showValue` additionally renders a persistent value label.

`Switch` shows the M3 check (selected) / close (unselected) icon inside the
handle by default; `showIcons={false}` restores the plain handle (the
unselected handle is larger with icons so the glyph fits).

## SearchBar

`SearchBar` is always 56px tall (`size="small"` is deprecated and maps to
56px). The clear button appears only when there is a value and the field is
neither `disabled` nor `readOnly`; clearing fires `onChange` (reading `""`),
`onValueChange("")`, and `onClear`, and keeps focus in the field.

`variant="fullScreen"` turns the bar into the expanding full-screen search
view: focusing opens a modal dialog with a back button, divider, and
suggestions — pass string suggestions via `suggestions` (rendered as
selectable rows, reported through `onSuggestionSelect`) or arbitrary
content as `children`. Control it with `open`/`defaultOpen`/`onOpenChange`;
`onBack`/`backLabel` cover the back button, and Escape dismisses the view.
The default `variant="docked"` renders the bar in place.

## DatePicker confirm mode

`DatePicker` uses M3 confirm mode: picking a day (or Today/Clear) only edits
a draft shown in the headline — `onValueChange` does not fire and the
submitted value does not change until OK (`confirmLabel`) commits it.
Cancel, Escape, and outside dismissal revert to the committed value.

## Form integration

`FormField` creates a stable control ID and provides `name`, `disabled`,
`required`, and validation state to `FormControl`. `FormControl` clones its
single control child with that `id`/`name` and connects `aria-labelledby`,
`aria-invalid`, `aria-required`, and `aria-describedby` to the label,
description, and message parts that actually render — including composite
controls such as `Select`, whose trigger receives the id and ARIA
references. Use `error` as a message string to render it automatically
through `FormMessage`.

## Rendering boundaries

Interactive controls (`Switch`, `Slider`, `Chip`, `Select`, `SearchBar`, `Autocomplete`, `FormField`, `DatePicker`, and `TimePicker`) declare a client boundary. `TextArea` remains server-compatible. Date and time values use stable strings (`YYYY-MM-DD` and `HH:mm`) so they can be passed through Server Component props and form submissions.

## Accessibility and localization

- Prefer an explicit `aria-label` for icon-only controls.
- `Select` delegates keyboard and focus behavior to Radix UI.
- `Autocomplete` implements combobox/listbox semantics and Arrow, Enter, and Escape handling.
- `DatePicker` accepts a locale and week-start preference; date values remain ISO calendar dates.
- `TimePicker` defaults to an accessible clock dial and also supports `mode="input"`; it accepts a locale, 12-hour or 24-hour presentation, and a minute step.
- Form components use semantic color roles, focus-visible outlines, reduced-motion handling, and forced-colors fallbacks.

### Required validation for composite pickers

`DatePicker` and `TimePicker` render button triggers and submit their
ISO/time value through a visually hidden native `date`/`time` input (not
`type="hidden"`, which is barred from constraint validation), so `required`
blocks an empty submit natively and hands focus to the trigger when
validation fails; the required state is also exposed to assistive
technology. `Autocomplete` submits through a hidden input and additionally
applies custom validity until an option is selected.
