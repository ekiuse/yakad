# Core Components

## Button

`Button` supports `filled`, `filledTonal` (alias `tonal`), `elevated`,
`outlined`, and `text` variants; `round` (default) and `square` shapes;
native disabled behavior; and Radix `Slot` composition through `asChild`.
With `asChild`, `disabled` also blocks the child's own activation handlers,
removes it from the tab order, and sets `aria-disabled` — anchors included.

The default size is `small`. Each expressive size carries its own container
height, padding, icon size, and label typography:

| `size` | Height | Label typography |
| --- | --- | --- |
| `extraSmall` | 32px | label-large |
| `small` (default) | 40px | label-large |
| `medium` | 56px | title-medium |
| `large` | 96px | headline-small |
| `extraLarge` | 136px | headline-large |

```tsx
<Button>Save changes</Button>
<Button variant="outlined" size="medium">Cancel</Button>
<Button asChild>
  <a href="/settings">Settings</a>
</Button>
```

## IconButton

Use `IconButton` for an icon-only action. An accessible name is required
through `aria-label`. It defaults to the `text` variant at `small` size and
accepts the same `size` scale as `Button`.

```tsx
<IconButton aria-label="Close" variant="text">
  <CloseIcon aria-hidden="true" />
</IconButton>
```

## Card

Cards support `elevated`, `filled`, and `outlined` variants. Content padding defaults to the Yakad `large` spacing token and can be overridden with a spacing alias, CSS length, or responsive window-width map.

```tsx
<Card variant="elevated" padding={{ compact: "medium", expanded: "large" }}>
  <CardHeader>
    <div>
      <CardTitle>Account overview</CardTitle>
      <CardDescription>Your current workspace status</CardDescription>
    </div>
    <CardIcon><AccountIcon aria-hidden="true" /></CardIcon>
  </CardHeader>
  <CardContent>...</CardContent>
  <CardActions>
    <Button variant="text">View details</Button>
  </CardActions>
</Card>
```

Set `interactive` only when the card itself represents one action. Import that card from `@yakad/ui/client` so it receives button semantics and keyboard activation. The static card from `@yakad/ui` does not install keyboard handlers. Avoid placing other interactive controls inside an interactive card. Use a regular non-interactive Card when its content contains links, buttons, inputs, or other controls.

## ButtonGroup

`ButtonGroup` provides a horizontal or vertical semantic group (`role="group"`,
named with `label` or `aria-label`). Its styles ship with Yakad and do not
depend on Tailwind CSS in the consuming application.

- `variant="standard"` (default): separate buttons with size-dependent
  spacing; the pressed/selected button grows while its neighbours compress.
- `variant="connected"`: 2px spacing, full/square outer corners and small
  inner corners; the selected button's corners morph to the outer shape.

An explicit `size` (the Button scale) is propagated to direct
`Button`/`ToggleButton` children, overriding their own size; omit it and
children keep their own size. `shape="round" | "square"` sets the outer
corner shape the same way. The group carries no selection semantics — use
`ToggleButtonGroup` for a managed single/multiple selection (see
actions-navigation).

```tsx
<ButtonGroup variant="connected" size="small" label="Text alignment">
  <Button variant="outlined">Left</Button>
  <Button variant="outlined">Center</Button>
  <Button variant="outlined">Right</Button>
</ButtonGroup>
```
