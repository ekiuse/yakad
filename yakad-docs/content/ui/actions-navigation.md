# Expressive Actions & Adaptive Navigation

Phase 6 adds action patterns and responsive navigation composition using YAKAD's Material 3 Expressive token system.

## Toggle buttons

```tsx
<ToggleButtonGroup label="Text formatting" type="multiple" defaultValue={["bold"]}>
  <ToggleButton value="bold">Bold</ToggleButton>
  <ToggleButton value="italic">Italic</ToggleButton>
  <ToggleButton value="underline">Underline</ToggleButton>
</ToggleButtonGroup>
```

A standalone `ToggleButton` supports `pressed`, `defaultPressed`, and
`onPressedChange`. Group members should provide a stable `value`.

`ToggleButton` uses the expressive Button scale — `extraSmall` 32px,
`small` 40px, `medium` 56px (default), `large` 96px, `extraLarge` 136px —
with Button's typography, padding, and icon size per size, plus
`variant="standard" | "outlined" | "filled"` and `shape="round" | "square"`
(the rest corner morphs when selected). A `ToggleButtonGroup` applies its
`size`/`shape` to children that do not set their own, and its `variant`
chooses the group type: `connected` (default; 2px spacing, small inner
corners) or `standard` (separate buttons, size-dependent spacing,
pressed/selected button grows). With `allowEmpty={false}`, re-clicking the
only selection changes nothing and emits no change events; otherwise
re-clicking clears a single selection with one `onValueChange(undefined)`.

## Floating action buttons

```tsx
<FloatingActionButton aria-label="Create item">＋</FloatingActionButton>

<ExtendedFloatingActionButton icon="＋">
  Create item
</ExtendedFloatingActionButton>
```

`FloatingActionButton` supports `primary`, `surface`, `secondary`, and
`tertiary` variants and the expressive sizes `small` 40px, `regular` 56px
(default), `medium` 80px, and `large` 96px. Note that `medium` used to be
the 56px container; that size is now `regular`, so an explicit
`size="medium"` renders larger than before. `ExtendedFloatingActionButton`
uses a visible text label and sizes `small` 56px (default), `medium` 80px,
and `large` 96px.

## FAB menus and split buttons

`FloatingActionButtonMenu` is the expressive FAB menu: a toggle FAB whose
icon morphs to a close glyph while pill-shaped actions stack above it.
Pass `items` (`{ label, icon?, disabled?, onSelect? }`), the closed-state
`icon`, and an `aria-label`; `closeIcon`/`closeLabel`, `menuLabel`,
`variant`, `size`, `align="start" | "end"`, an optional `scrim`, and
controlled `open`/`onOpenChange` are also available. Escape and outside
pointer-down close it, opening focuses the first enabled action, arrow keys
move between actions, and closing returns focus to the toggle.

```tsx
<FloatingActionButtonMenu
  aria-label="Create"
  icon={<AddIcon aria-hidden="true" />}
  items={[
    { label: "Task", onSelect: createTask },
    { label: "Event", onSelect: createEvent },
  ]}
/>
```

`FabMenu`, `FabMenuTrigger`, `FabMenuContent`, and `FabMenuItem` remain as
legacy aliases over the accessible YAKAD Menu primitives. Use
`FabMenuTrigger` with `asChild` and a `FloatingActionButton`:

```tsx
<FabMenu>
  <FabMenuTrigger asChild>
    <FloatingActionButton aria-label="Create">＋</FloatingActionButton>
  </FabMenuTrigger>
  <FabMenuContent>
    <FabMenuItem onSelect={createTask}>Task</FabMenuItem>
    <FabMenuItem onSelect={createEvent}>Event</FabMenuItem>
  </FabMenuContent>
</FabMenu>
```

`SplitButton` accepts a primary action through `onAction` and menu options
through `menuItems`. It takes Button's `variant`s, the expressive `size`
scale (default `medium`), `shape="round" | "square"`, `disabled`, and a
controlled menu `open`/`onOpenChange`; `menuLabel` names the chevron
trigger and `aria-label` can name the primary action. While the menu is
open the chevron rotates and the inner corners open into a pill.

```tsx
<SplitButton
  menuLabel="More save options"
  onAction={save}
  menuItems={<MenuItem onSelect={saveAs}>Save as…</MenuItem>}
>
  Save
</SplitButton>
```

## Toolbars

`Toolbar`, `FloatingToolbar`, and `DockedToolbar` require an accessible
`label`. The expressive toolbar types are `variant="floating"` (pill) and
`variant="docked"` (full-width bar); `FloatingToolbar`/`DockedToolbar` are
presets for them, and the legacy `variant="standard"` aliases floating.
`colorScheme="vibrant"` switches either type to the primary-container
color scheme (`variant="vibrant"` is shorthand for a vibrant floating
toolbar). Arrow keys move focus between enabled `ToolbarButton` children
(with RTL-aware horizontal direction); Home and End move to the first and
last item. Icon-only toolbar buttons should provide an `aria-label`.

## Carousel

```tsx
<Carousel label="Featured projects">
  <CarouselPrevious />
  <CarouselContent>
    <CarouselItem size="medium">...</CarouselItem>
    <CarouselItem size="medium">...</CarouselItem>
  </CarouselContent>
  <CarouselNext />
  <CarouselIndicators />
</Carousel>
```

The carousel uses native scrolling and CSS scroll snapping. It respects reduced-motion preferences and does not require browser APIs during server rendering.

## Adaptive navigation

`NavigationSuite` is the adaptive navigation API. Import it from `@yakad/ui/client`. `bar`, `rail`, and `drawer` are its slots. The server render mounts the compact slot. After hydration, only the slot for the current window class stays mounted: the bar in the compact window, the rail from the medium window, and the drawer from the expanded window. Optional `large` and `extraLarge` slots override the drawer on those windows. If a larger slot is omitted, the last supplied layout remains mounted. A window smaller than every supplied slot mounts nothing. `compact`, `medium`, and `expanded` remain as aliases of `bar`, `rail`, and `drawer`.

```tsx
<NavigationSuite
  bar={<NavigationBar aria-label="Primary">...</NavigationBar>}
  rail={<NavigationRail label="Primary">...</NavigationRail>}
  drawer={<NavigationRail label="Primary" expanded>...</NavigationRail>}
/>
```

`NavigationBar` heights are `size="short"` (64dp, default) and
`size="tall"` (80dp); the former 56dp short bar no longer exists, and
`ShortNavigationBar` is a deprecated alias for the 64dp short bar.
`itemLayout="vertical"` (default) stacks each label under its icon;
`itemLayout="horizontal"` places it beside the icon.
`labelVisibility="always" | "selected" | "never"` controls label display;
visually hidden labels remain available to assistive technology.

The collapsed `NavigationRail` is 96dp wide (the legacy `size` prop is
deprecated: `compact` is an 80dp opt-in, `standard`/`wide` both render
96dp). `expanded` renders the wide labelled rail — horizontal items,
labels always visible — at `expandedWidth` px (default 256, clamped to
220–360). `variant="modal"` overlays the content with a scrim instead of
sitting in flow: it is a modal dialog that focuses the first destination
on open, traps Tab, closes on Escape or a scrim click, and returns focus
on close. Control it with `open`/`defaultOpen`/`onOpenChange` and name the
scrim dismiss control with `scrimLabel`.

## Flexible app bar

`FlexibleAppBar` supports a headline, optional subtitle, leading content, actions, controlled or uncontrolled collapsed state, and optional scroll tracking. It can be sticky without requiring consumer styles.

All components use package-owned styles and generated Material semantic tokens. Consumer `className` and `style` props are optional escape hatches, not requirements.
