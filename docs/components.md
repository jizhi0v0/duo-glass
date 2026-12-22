# Window controls, navigation and forms

[Playground](https://duoupdater.app/duoglass#components) ·
[Sample source](../playground/Components.tsx) · [Install from source](../README.md#build-from-source)

These entries are in the `0.3.0-rc.1` source build. Pack the checkout
before installing it in a consumer. Each group has its own CSS import.
Use React 18 or newer for the interactive components. Supply text in the
reader's language, including accessible labels for icon buttons.

## Forms

```tsx
import { useState } from "react";
import { Checkbox, FormGroup, FormRow, InfoButton, Picker, Stepper } from "@duoupdater/glass/forms";
import "@duoupdater/glass/forms.css";

export function GridOptions() {
  const [visible, show] = useState(true);
  const [color, setColor] = useState("blue");
  const [columns, setColumns] = useState(3);
  return (
    <FormGroup heading="Grid" footer="Applies to new documents.">
      <FormRow>
        <Checkbox label="Show grid" checked={visible} onChange={show}
          accessory={<InfoButton label="About the grid" text="Grid lines are hidden when you print." />} />
      </FormRow>
      <FormRow description="Choose a line color.">
        <Picker label="Color" trailing value={color} disabled={!visible}
          options={[{ value: "blue", label: "Blue" }, { value: "gray", label: "Gray" }]}
          onChange={setColor} />
      </FormRow>
      <FormRow>
        <Stepper label={"Columns · " + columns} min={1} max={6} value={columns}
          disabled={!visible} onChange={setColumns} />
      </FormRow>
    </FormGroup>
  );
}
```

- `FormGroup` places its children in a card. `heading` and `footer` are
  optional. `FormRow` accepts div attributes and an optional `description`.
- `Checkbox` uses a native checkbox. Its label and optional description
  both toggle the field. The optional `accessory` is outside the label
  so a help button can act independently.
- `Picker` takes string values, labels and optional per-option `disabled`
  flags. `trailing` aligns the control to the far edge when space permits.
  An `accessory` sits beside the label. Before hydration and without the
  Popover API the field uses a native select. With the API, a focused
  combobox opens a glass list. Click a row or drag from the field and
  release on another row. Use arrows, Home, End or type a prefix to
  highlight a choice. Enter or Space commits it. Escape cancels.
- `InfoButton` takes a localized accessible `label` and plain `text`.
  Hover or focus to preview the tooltip. Click or tap to keep it open.
  Click again, press Escape or move focus away to dismiss it. The
  tooltip floats above the button and flips below near the top edge.
  When text overflows, use the arrow keys, Page Up, Page Down, Home or
  End to scroll while focus stays on the button. Forms use React DOM
  for a portal in browsers without the Popover API.
- Both popups use the viewport by default. Add `data-dg-desktop=""` to
  a containing element to keep them within the visible part of a demo.
- `Stepper` takes an integer within inclusive `min` and `max` bounds.
  Include the visible value in `label`. Use the up and down arrows, Home
  and End, or hold a button to repeat. Use `increaseLabel` and
  `decreaseLabel` to translate the buttons. The field stops repeating on
  release, pointer exit, cancellation, Escape, blur or a visibility change.
- All three fields are controlled. Pass the next value back after
  `onChange`. Set `disabled` to prevent changes without losing the value.

## Navigation

```tsx
import { useState } from "react";
import { SearchField, SidebarList } from "@duoupdater/glass/navigation";
import "@duoupdater/glass/navigation.css";

const colors = [
  { id: "blue", label: "Blue" },
  { id: "gray", label: "Gray", disabled: true },
  { id: "red", label: "Red" },
];

export function ColorList() {
  const [query, filter] = useState("");
  const [selected, select] = useState("blue");
  const items = colors.filter(c => c.label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <SearchField label="Find a color" value={query} onChange={filter} />
      <SidebarList label="Colors" selected={selected} onSelect={select}
        groups={[{ id: "palette", label: "Palette", items }]} empty="No matching colors" />
    </>
  );
}
```

`SearchField` accepts `placeholder`, `clearLabel`, `autoFocus` and `disabled`.
Escape clears the query or blurs an empty field. The clear button returns
focus to the input. The host filters the data and chooses the empty state.

`SidebarList` groups and items take stable IDs and display labels. Keep IDs
unique even when translated labels coincide. Items can include `icon`,
`detail` and `disabled`. The list has one Tab stop. Up and Down move the
selection through enabled rows across groups. Home and End jump to the
first and last enabled row. Filtering can leave the selected ID outside
the visible results. Tab then lands on the first enabled result. The
second argument of `onSelect` distinguishes keyboard navigation
(`"navigate"`) from a click, Enter or Space (`"activate"`). An overlay can
stay open while the reader moves down the list and close on activation.

`ToolbarButton` takes a `label` and standard button props. Put related
buttons in `Window.Group`. `SidebarToggle` takes `expanded`, `onChange`
and an optional `label`. Place it between `Window.Sidebar` and `Window.Main`
inside a `WindowSurface`. Toggling requests a new boolean value. The host
owns focus transfer and makes hidden content inert.

## Window actions

Start with [the static shell](../README.md#desktop-window). Pass
`lights={<WindowControls title="Notes" onAction={handle} />}` to `Window`
to receive close, minimize, fullscreen, exit and zoom requests. Import
both from `@duoupdater/glass/window` and load `window.css`. The second
argument tells the host whether the user activated a control with the
keyboard or a pointer. Use `zoomOnly` to give green a plus symbol.

For a movable window, also import `WindowSurface` and `applicationLayout`
from `@duoupdater/glass/desktop` and load `@duoupdater/glass/desktop.css`.
The [Playground frame](../playground/WindowPreview.tsx) shows the wiring.
The [state hook](../playground/useWindowScene.ts) manages multiple examples.

1. Give the stage a positioned box. Pass its pixel size, saved bounds or
   `null`, preferred and minimum dimensions, sidebar width and optional
   tile to `applicationLayout`. Coordinates are relative to the stage.
   A regular window can move partly offstage. The layout keeps a grip
   reachable and constrains tiles to the available size.
2. Pass a `SurfaceState` in `item`, `active`, an accessible `label`,
   `setDrag` and `focusAfterDismiss`. Supply `Window` parts as children.
   `behavior` selects `"tile"`, `"vertical"` or `"fullscreen"`. In tile
   mode, hover over green or press Down on it to open the layout choices.
   `labels` supplies localized control and menu names.
3. Keep `WindowDrag | null` in the host. Pass its `grab` back to the
   surface. Display draft bounds during a drag and save the adjustment
   only on `commit`. Escape or lost capture discards the draft.
4. Handle `act` requests in the host. Keep the normal placement while
   filling or tiling. Set `hidden` to `"minimized"` or `"closed"` and keep
   the surface mounted for its transition. `slot` describes the restore
   button's bounds. Return a focusable destination from `focusAfterDismiss`.

The surface animates changes and respects reduced motion. The host owns
the application state, window order, restore buttons and keyboard shortcuts.
The controls never operate system windows.
