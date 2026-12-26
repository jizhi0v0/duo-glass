# DuoGlass

DuoGlass brings translucent popovers, search fields, menus and callouts to
HTML. Optional React components add highlights, wallpaper refraction,
[desktop windows](#desktop-window), navigation, forms, overlays and lists.

**[0.3.1](https://www.npmjs.com/package/@duoupdater/glass/v/0.3.1)** · [Component guide](docs/components.md) ·
[Examples and upgrades](docs/consumer.md) · [Changes](CHANGELOG.md)

**[Open the Playground](https://duoupdater.app/duoglass)** ·
[Roadmap](ROADMAP.md) ·
[@duoupdater/glass on npm](https://www.npmjs.com/package/@duoupdater/glass) ·
[Download v0.3.1](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.3.1) ·
[See it in DuoUpdater](https://duoupdater.app/) ·
[MIT license](LICENSE)

[![DuoGlass Playground showing a translucent wallpaper picker and controls for blur, tint, highlights and refraction](https://raw.githubusercontent.com/jizhi0v0/duo-glass/v0.3.1/playground/preview.png)](https://duoupdater.app/duoglass)

## Quick start

### Plain HTML

Download [duoglass.css](https://github.com/jizhi0v0/duo-glass/releases/download/v0.3.1/duoglass.css)
and save it beside your HTML file. This example works offline.

```html
<link rel="stylesheet" href="./duoglass.css">
<div style="padding: 40px; background: linear-gradient(120deg, #4767cd, #e677ab)">
  <section class="dg-window" style="position: relative; color-scheme: light dark; color: CanvasText">
    <div class="dg-content" style="padding: 24px">Hello, glass.</div>
  </section>
</div>
```

### Bundlers and React

```sh
npm install @duoupdater/glass@0.3.1
```

Import the stylesheet once in your app's entry point. For windows, forms,
menus and lists, see the [component guide](docs/components.md).

```js
import "@duoupdater/glass/material.css";
```

The CSS and callout helper have no runtime dependencies. The interactive
examples use React 18 or newer and a matching version of React DOM.
Forms, overlays and collections use React DOM for portals. The wallpaper effect also
requires Canvas 2D and `ResizeObserver`.

### Customize the glass

Use the [Playground](https://duoupdater.app/duoglass) to tune blur, tint
and corners. Choose **Export** to copy CSS overrides or a JSON preset.

Try opening the sort menu over the wallpaper list. The menu blurs the
live text underneath it. Switch to Grid and move the Refraction slider
to see how the edges of the window bend the wallpaper.

See the [styling and component contract](https://github.com/jizhi0v0/duo-glass/blob/v0.3.1/docs/consumer.md#supported-styling-and-window-parts)
for supported class names, theme variables and window parts.

## Other installation options

### GitHub archive

To pin the GitHub release, install the v0.3.1 archive directly.

```sh
npm install https://github.com/jizhi0v0/duo-glass/releases/download/v0.3.1/duoupdater-glass-0.3.1.tgz
```

### Build from source

Run `npm ci` and `npm pack` in a checkout of the
[source repository](https://github.com/jizhi0v0/duo-glass). Copy the
archive into your app and pass its path to `npm install`. Keep the archive
with your manifest and lockfile for reproducible installs.

The package contains CSS, ES modules, TypeScript declarations and the
license. The editor and its artwork stay in the source repository.

Run `npm run build:css` for a standalone `duoglass.css` that includes all
component styles.
Follow the [consumer walkthrough](docs/consumer.md) to build a CSS-only
panel or a React reading list outside this repository.

## Playground

Open the [hosted Playground](https://duoupdater.app/duoglass). To run it
locally, use `npm ci` and `npm run playground` in this repository, then visit
[127.0.0.1:4173](http://127.0.0.1:4173/). Under **Popover**, select a surface
or use the search field, sort button and info button in the preview. Pick
Grid to inspect the edges. For a single-pass panel, switch off Highlights
and set Refraction to zero.

Under **Windows**, choose **Window** or open [the window preview](https://duoupdater.app/duoglass#window).
Drag the title bar to move the empty Finder-style shell or drag an edge or
corner to resize it. Drag the divider to adjust the sidebar. Pull it far
enough left to collapse it, then switch **Sidebar** on to restore its width.
Press Escape to cancel a drag. With the frame focused, arrow keys move it
and Shift + arrow keys resize it. Click the wallpaper to make it inactive.

The Playground gives the traffic lights actions inside the canvas. Red
closes the window and yellow minimizes it. Select its name at the bottom
right to reopen or restore it. Green fills the canvas. Move to the top
edge to reveal the lights again, or press Escape to return. Option-click
green to fit the empty folder and repeat to restore the previous size.
Moving or resizing the fitted window sets a new placement.

Choose **Stack** or open [two overlapping windows](https://duoupdater.app/duoglass#stack).
Press either document to bring it forward. The rear red and yellow buttons
work without raising that window. Use **Front** to reach a covered window,
or Tab to its frame and press Enter or Space. Tab again to reach the lights.
Clicking the wallpaper makes both windows inactive and keeps their order.
The inspector and Export follow the front window, even when both are inactive.

Choose **Settings** or open [System Settings](https://duoupdater.app/duoglass#settings).
Drag the title bar to move the window. Its width and sidebar are fixed on
desktop. Drag the top or bottom edge to resize it, or focus the frame and
press Shift + Up or Down. Click green to fill the available height and
click again to restore the previous size. As in System Settings, moving
the window at full height clears the previous size. Drag an edge to
resize it again. The search field accepts and clears text. The shell has
no settings data or results. Narrow screens get a smaller frame and sidebar.

Choose [Components](https://duoupdater.app/duoglass#components) for individual
controls. Click the current example in the inspector to search by name or
group, then press Enter to open the highlighted result. In this checkout,
both searches also accept export names such as `InfoButton` and
`useWindowStack`. Expand **Import** under the selector to copy the
selected API's import and any matching stylesheet. Use the previous
and next buttons to step through the catalog, even with the sidebar hidden.
In the window sidebar, filter the list, Tab into it and use the arrow keys
to change examples. Try the glass color picker, a help tooltip, a grouped form
or the press-and-hold stepper. In Window stack, open three documents and
cycle, minimize and restore them.
Hover over the green light on the frame for tiling options. Double-click its
title bar to fill the canvas or restore the previous position.

To see how the controls work together, open the gear in the menu bar
demo on the [DuoUpdater home page](https://duoupdater.app/) at desktop width.
See the [site source](https://github.com/jizhi0v0/duo-updater-site#duoglass) and
[application reference](docs/updater.md) for measured behavior and limits.

Window, Stack, Settings and Components keep separate layouts. Each frame remembers its position,
size, sidebar and material edits when switching previews. Reset restores the
initial arrangement. Export includes the visible sidebar width and leaves
out placement, stacking order and search text. See the
[interaction notes](docs/window-interactions.md)
for the Finder and System Settings measurements.

The preview uses the package's own exports. After editing `src/`, run
`npm run build` and refresh the page. Use `npm run playground:build` for
a static preview in `playground/out/`.

Run `npm run test:unit` with a Node version that can import TypeScript.
For the [regression suite](docs/consumer.md#verify-a-release-locally),
run `npx playwright install webkit` once, then `npm test`.

Light and dark material edits are independent. The active and sidebar switches
carry across appearances. Reset restores the current preview for this appearance.
Reloading clears the previews. Export copies the selected surface's CSS
overrides or a versioned JSON preset. The JSON includes
component options such as the popover's refraction offset or the window's
active state. The CSS export shows the matching React options alongside it.

## Desktop window

Import the window component and its stylesheet separately. The host sizes the
frame, supplies the toolbar controls and owns the content of both panes.

```tsx
import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/window.css";

export function Documents() {
  return (
    <Window style={{ width: "min(920px, 100%)", height: 436 }}>
      <Window.Sidebar />
      <Window.Main>
        <Window.Toolbar>Documents</Window.Toolbar>
        <Window.Content />
      </Window.Main>
    </Window>
  );
}
```

Only the sidebar samples the background. Omit `Window.Sidebar` to extend the
document across the frame. The toolbar automatically leaves space for the
traffic lights. Wrap related controls in `Window.Group` for a rounded toolbar
group. The built-in lights are decorative. To supply your own controls,
pass a React element as `lights`. Use a `.dg-lights` wrapper for the built-in
position and toolbar clearance, or pass `lights={null}` to omit them. The
host owns all actions. The shell never controls OS windows or files.

For a Settings-style layout, put the search field inside `Window.Sidebar`
and the navigation group inside `Window.Toolbar`. Set `--dg-sidebar-width`
to `232px` on the frame. Import the popover stylesheet too if the search
field uses `dg-field`. The host decides which edges can resize, how the
green button behaves and where to keep the last window position.

The frame follows the system appearance by default. Use `appearance="light"`
or `appearance="dark"` to pin it, and `active={false}` for the inactive look.
Set `--dg-sidebar-width`, `--dg-blur`, `--dg-tint-opacity` and `--dg-radius` on
`.dg-frame` to customize the window. Reduced transparency uses a solid sidebar.

## Popover stylesheets

Import `@duoupdater/glass/material.css` once to follow the system appearance.
For an explicit theme, load `@duoupdater/glass/base.css` instead, then add
`@duoupdater/glass/dark.css` for dark mode. The host controls text color
and `color-scheme`. Load custom styles after the materials.

All four surfaces support `--dg-radius`, `--dg-blur` and `--dg-tint-opacity`
(0 to 1). Set `--dg-tint` to replace the preset color and its opacity, or
`--dg-filter` to replace the entire filter including its blur.

## Popover panel

Position the element and wrap its children in `dg-content` to keep them
above the glass. Keep overflow visible so the filter can sample outside
the window. Clip scrolling content separately.

```tsx
import "@duoupdater/glass/material.css";
import { GlassHighlights } from "@duoupdater/glass/react";

export function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="dg-window" style={{ position: "relative" }}>
      <GlassHighlights />
      <div className="dg-content">{children}</div>
    </section>
  );
}
```

The component mixes an 18px blur into the backdrop before applying a 6px
blur and the color adjustments. Override `--dg-diffusion` (a fraction from
0 to 1) and `--dg-blur` (a length) on the window to tune the mix. For a
CSS-only window, omit the component and its import. That uses a single
blur of 9.5px in light mode and 9px in dark mode.

Use `--dg-edge` and `--dg-light` to change the rim, and `--dg-sheen` for
an optional color fading down from the top of the diffusion layer.
`--dg-bleed` controls how far past each edge to sample (28px by default).
For secondary labels over the preset window, use the following pair.
For icons, substitute `--dg-symbol-ink` for `--dg-ink`. These variables
fall back to ordinary text when the user's contrast settings require it.

```css
.caption {
  color: var(--dg-ink, currentColor);
  mix-blend-mode: var(--dg-blend, normal);
}
```

## Search fields and menus

Both materials work with CSS alone. `dg-field` supplies the inner glow,
rim and a focus ring around the whole field. Set `--dg-focus` to change
the ring color. The host styles the input and handles search.

```html
<label class="dg-field" style="display: flex; padding: 6px 10px">
  <input type="search" aria-label="Filter" style="background: none; border: 0; color: inherit">
</label>
```

Position `dg-menu` relative to the trigger. It has its own radius, shadow
and 16px bleed. Keep the contents above the backdrop. The host handles
placement, focus, keyboard navigation and dismissal.

```html
<div class="dg-menu" style="position: absolute; padding: 6px">
  <div class="dg-content">
    <button type="button">Sort by name</button>
  </div>
</div>
```

## Refraction over a known wallpaper

For an opaque CSS wallpaper, put `WallpaperRefraction` first inside the
desktop, before the menu bar and the glass window. It inherits the background
of its parent. The window must be a positioned sibling with the same offset
parent and a uniform radius in pixels. Keep the same target mounted while
the effect is active. Its position should follow the size of the desktop
or window. Remove the effect when hiding the window.

For a nested menu whose position is already calculated, pass a measured
`{ x, y, width, height, radius }` as `target` instead of a ref. Use whole CSS
pixels relative to the wallpaper and update the bounds when the menu moves.
Use measured bounds for radius changes that do not resize the element.
The refraction layer stays behind the windows so the menu still samples the
actual text and controls underneath it.

```tsx
"use client";

import { useRef } from "react";
import { WallpaperRefraction } from "@duoupdater/glass/refraction";
import { GlassHighlights } from "@duoupdater/glass/react";
import "@duoupdater/glass/material.css";

export function Desktop() {
  const panel = useRef<HTMLElement>(null);
  return (
    <div style={{ position: "relative", height: 400, background: "linear-gradient(65deg, #08c, #f96)" }}>
      <WallpaperRefraction target={panel} />
      <section className="dg-window" ref={panel} style={{ position: "absolute", inset: 40 }}>
        <GlassHighlights />
        <div className="dg-content">Updates</div>
      </section>
    </div>
  );
}
```

The default `offset` of 56 CSS pixels is the maximum inward sampling
distance. It falls off quadratically to zero across the outer `band` of
10 CSS pixels. The field scales during resize and is recalculated after
64 ms of stable geometry. The two most recent sizes stay cached while
mounted. The canvas only generates a displacement field for an SVG filter.
The field contains no screen or page pixels. The example requires data
images and a background aligned to the full desktop. For a scrolling page
or live content underneath, use the basic window without this extra layer.

## Anchored callout

Use the following structure inside a positioned host. Set explicit geometry
on the callout with border-box sizing. Keep padding on the content.

```html
<aside class="dg-callout" style="position:absolute; width:300px; box-sizing:border-box">
  <svg class="dg-callout-edge" aria-hidden="true"><path /></svg>
  <div style="position:relative; padding:14px">Details</div>
</aside>
```

```ts
import { shapeCallout } from "@duoupdater/glass/callout";

const box = document.querySelector<HTMLElement>(".dg-callout")!;
const outline = box.querySelector<SVGPathElement>(".dg-callout-edge path")!;
shapeCallout(box, outline, 150, false);
```

Call after layout and again when the anchor, size, radius or bleed changes.
The third argument is the trigger's horizontal center measured from the
callout's left edge, in untransformed CSS pixels. Pass `true` when the
callout is above the trigger. By default the pointer stops at the corners.
For a tooltip near the edge, pass `true` as the fifth argument to narrow the
adjacent corner and keep the tip aligned. Reserve 11px for the pointer. Use a uniform
radius and supply the bleed in pixels. The SVG mask and the outline share
one path. The host must allow data-URL images. The caller manages dismissal,
focus, positioning and any observers.

## Opening motion

Menus and callouts animate when they appear. Set the menu’s
`transform-origin` to the trigger position. `shapeCallout` sets it at the
pointer tip, including when the pointer is constrained by a corner.

Add `dg-popup` to a window or dialog when opening it to use the same
250ms scale and 120ms fade. Remove the class on close if the element
stays mounted. The fade runs on the pseudo-elements and direct children,
so wrap content that has its own animations. With reduced motion enabled,
the surfaces appear immediately.

## Rendering limits

- The default material follows the system's light and dark appearances. The
  highlight layer uses an inline SVG color transform or a WebKit blend.
  Only the optional refraction layer creates a canvas. All layers run
  without a continuous animation loop, screen capture or remote dependencies.
- A browser without backdrop filters gets a solid canvas color. Browsers
  that report reduced transparency use the same opaque treatment. Motion
  is controlled by the host.
- The visual reference is the DuoUpdater 0.5.47 menu bar window on macOS
  27.2 at 2×. The presets approximate this specific popover. Color management,
  nested backdrops, high-contrast edges, fonts and GPU compositing vary
  by browser. Compare both appearances on the target background at actual size.

## License

DuoGlass is released under the [MIT License](LICENSE). The standalone
Playground bundles React, React DOM, Scheduler and Lucide icons.
[View the third-party notices for the hosted Playground](https://duoupdater.app/duoglass/THIRD-PARTY-NOTICES.txt).
