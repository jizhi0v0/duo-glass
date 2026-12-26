# Windows, navigation, forms and collections

[Playground](https://duoupdater.app/duoglass#components) ·
[Sample source](../playground/Components.tsx) · [Examples and installation](consumer.md)

Install with `npm install @duoupdater/glass@0.3.1`.
Each group has its own CSS import.
Use React 18 or newer and matching React DOM for the interactive examples. Supply text in the
reader's language, including accessible labels for icon buttons.

Import each entry below from `@duoupdater/glass/<entry>`. Load styles
once in the browser entry point. A server renderer can import the
components separately.

| Entry | Stylesheet | Use |
| --- | --- | --- |
| `window` | `window.css` | Frame, sidebar, toolbar, traffic lights and content |
| `desktop` | `desktop.css` and `window.css` | Controlled movement, layout and stacking |
| `navigation` | `navigation.css` | Search, sidebar lists and toolbar actions |
| `forms` | `forms.css` | Rows, inputs, help and value controls |
| `overlays` | `overlays.css` | Action menus, popovers, sheets and alerts. Includes forms |
| `collections` | `collections.css` | Tabs, sources, detail and progress. Includes overlays |

For popovers, see the [material and highlights](../README.md#popover-panel),
[wallpaper refraction](../README.md#refraction-over-a-known-wallpaper)
and [callout](../README.md#anchored-callout) entries.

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
  optional. Pass an `accessory` such as `InfoButton` beside the heading.
  `FormRow` accepts div attributes and an optional `description`.
- `Checkbox` uses a native checkbox. Its label and optional description
  both toggle the field. The optional `accessory` is outside the label
  so a help button can act independently.
- `TextField` renders a native single-line input. Supply `label` for its
  accessible name. It takes normal input props, including `readOnly`,
  `placeholder`, `defaultValue` and `onChange` with the browser event.
  Use `class="dg-text-field"` for the same style in HTML.
- `SegmentedControl` wraps native radios with a shared, instance-specific
  name. Supply `label`, a string `value`, `options` with distinct values
  and labels, and `onChange(value)`. Set `disabled` on a particular option
  or on the group. Arrow keys move between enabled choices. Use short
  labels for this control and a `Picker` for longer lists.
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
  On a zoomed page the available space follows the visible viewport.
  Keep the trigger in view and let long help text scroll inside the bubble.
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

### Multiple windows

`useWindowStack` from `@duoupdater/glass/desktop` tracks string IDs in
front-to-back order. See the [three-document example](../playground/StackSample.tsx).

```tsx
import { useWindowStack } from "@duoupdater/glass/desktop";

export function Documents() {
  const stack = useWindowStack<"notes" | "agenda">("notes");
  return <>
    <button onClick={() => stack.show("agenda")}>Open agenda</button>
    <button onClick={() => stack.cycle()} disabled={stack.order.length < 2}>Next</button>
    <button onClick={() => stack.active && stack.dismiss(stack.active, "minimized")}
      disabled={!stack.active}>Minimize</button>
    <output>{stack.front ?? "No open windows"}</output>
  </>;
}
```

- `show(id)` opens, restores or raises a window. `dismiss(id)` closes it.
  Use `dismiss(id, "minimized")` for a restore button. `states.get(id)`
  returns `undefined` until first open, then an `"open"`, `"closed"` or
  `"minimized"` value. `reset()` returns to the optional initial ID.
- `front` is the first open window or `undefined`. `active` follows
  `front` until `deactivate()`, which keeps all windows in place while a
  menu has focus. `cycle()` moves the front window to the back.
  `cycle(true)` moves the last window to the front.
- Keep a stable DOM order. Derive each open window's `z-index` from
  `stack.order.length - stack.order.indexOf(id)`. Restore focus to the
  exposed window or its launcher. The hook leaves placement, DOM focus
  and shortcuts to the host.

## Menus, popovers and sheets

Import `@duoupdater/glass/overlays.css` once. It includes the forms
stylesheet. The components use the browser top layer to escape clipped
windows. An ancestor marked `data-dg-desktop` bounds placement.
A modal sheet and its menus can use the visible viewport when the desktop
has scrolled too far out of view. Pinch zoom and a software keyboard can
change that space without resizing the page. A layout resize still
dismisses transient menus.

```tsx
import { useState } from "react";
import { ActionMenu, Sheet } from "@duoupdater/glass/overlays";
import "@duoupdater/glass/overlays.css";

export function DocumentActions() {
  const [open, setOpen] = useState(false);
  return <>
    <ActionMenu label="Document" items={[
      { label: "Properties…", action: () => setOpen(true) },
    ]}>{props => <button type="button" {...props}>Actions</button>}</ActionMenu>
    <Sheet open={open} title="Properties" onCancel={() => setOpen(false)}>
      <p>Draft document</p>
      <div className="dg-sheet-actions">
        <button className="dg-button" type="button" onClick={() => setOpen(false)}>Done</button>
      </div>
    </Sheet>
  </>;
}
```

- Spread the menu props onto a focusable trigger. Set `contextOnly` on
  `ActionMenu` to keep its primary click. Right-click or press Shift-F10.
  Each `MenuItem` has a label and either an action or a list of child items.
  Use `checked` for a checkmark, `disabled` to skip a choice and
  `dividerBefore` to start a group. Arrows, Home, End and prefix search
  highlight items. Right opens a submenu. Left and Escape return one level.
- `Popover` takes a trigger node, a text label, optional trigger className
  and width, and interactive children. Tab can enter the content. Escape
  returns focus to the button. An outside click dismisses it. For short
  passive explanations use the hover and focus previews of `InfoButton`.
- `Sheet` and `Alert` take open, title, onCancel and children. Keep them
  mounted when toggling open to allow the exit transition to reverse.
  The dialog is modal for the document. Use data-initial-focus on the
  initial control. The browser restores prior focus after closing.
  To hand off to a second dialog after focus returns, use onAfterClose.
  A sheet accepts width and height in CSS pixels. An alert adds a message
  and stacks its action buttons vertically. Supply the actions and choose
  when to commit or discard state in the application.

## Collections and detail views

```tsx
import { useState } from "react";
import {
  DetailPane, Progress, SourceList, TabStrip,
} from "@duoupdater/glass/collections";
import "@duoupdater/glass/collections.css";

export function ReadingList() {
  const [tab, setTab] = useState("books");
  const [book, select] = useState("atlas");
  const [expanded, show] = useState(true);
  const items = [
    { id: "atlas", label: "Atlas", detail: "12 chapters" },
    { id: "field", label: "Field notes", detail: "6 chapters" },
  ];
  return <>
    <TabStrip label="Library" value={tab} onChange={setTab} items={[
      { id: "books", label: "Books", count: items.length },
      { id: "saved", label: "Saved", count: 0 },
    ]} />
    {tab === "books" ? <div style={{ display: "flex", height: 300 }}>
      <SourceList label="Books" selected={book} onSelect={select}
        sections={[{ id: "recent", label: "Recent", expanded, items }]}
        onToggle={() => show(!expanded)} />
      <DetailPane label="Reading" header={items.find(i => i.id === book)?.label}>
        <Progress label="Read" value={book === "atlas" ? 0.5 : 0.25} />
      </DetailPane>
    </div> : <p>Nothing saved yet.</p>}
  </>;
}
```

- `TabStrip` accepts stable string IDs, an optional icon, count, total,
  disabled state and the ID of a panel in `controls`. The total reserves
  digit space while filtering. Left and Right skip disabled tabs. Home
  and End jump to the ends. Drag across tabs to preview a selection,
  release to commit or press Escape to cancel.
- `SourceList` uses one keyboard stop. Supply unique item IDs across
  sections. An unlabeled section is flat. A labeled section can be
  collapsed by setting `expanded` in response to `onToggle(sectionID)`.
  `onSelect(id, action)` distinguishes navigation with the arrow keys from
  activation by click, Space or Enter. Use `empty` for no results. Icons,
  details and accessories belong inside a button. Supply actions through
  the row's `menu` instead of nesting controls in the label.
- `Progress` accepts a fraction from 0 to 1 and an accessible label.
  Set `ring` for a compact circular indicator. The host owns the timer.
- `DetailPane` takes a label, header and children. Pass an optional
  toolbar and navigation column. A height on the containing element lets
  navigation and content scroll independently while the header stays put.
  Provide the selection, focus policy and empty detail in the host.
