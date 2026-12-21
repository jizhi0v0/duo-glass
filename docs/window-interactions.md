# Desktop window interactions

Updated 2026-12-21 · [Window](https://duoupdater.app/duoglass#window) · [Stack](https://duoupdater.app/duoglass#stack) · [Settings](https://duoupdater.app/duoglass#settings)

**Progress** · P0, P1, P2 and the WebKit startup fix are live in the hosted Playground.
The [DuoUpdater settings reference](updater.md) covers P3–P5 on the
home page. See the [DuoGlass roadmap](../ROADMAP.md) for later work.

| Milestone | DuoGlass | Site |
| --- | --- | --- |
| P0 · One window | `07ae4fb` | `7e0fb3f` |
| P1 · Stacking, focus and window controls | `da1b81b` | `64ddf50` |
| P2 · System Settings and WebKit startup | `d06cc32` | `db07237` |

In the P0–P2 reference scenes, leave the main panes and sidebar lists
empty in Finder and System Settings. Check each interaction in a macOS VM, then
exercise the same gestures in the browser. Record the result here before
moving to the next step. Keep recordings and machine details out of the repo.

## Starting point

- [x] DuoGlass 0.2.0 (`271cc1c`) includes the frame, lights, optional sidebar,
  adaptive toolbar groups, active and inactive appearances, and a Window scene.
- [x] The site (`8c48793`) serves the scene. The menu bar demo opens at full
  size and fades for 150 ms with blur and elapsed time intact.
- [x] The baseline Finder capture at 2× measures 920 × 436 pt with a 171 pt
  sidebar and 52 pt toolbar. The web preview adapts to narrower canvases.

## P0 · One window

1. [x] **Move.** Record the draggable parts of Finder's title bar and the
   relationship between the pointer and the frame. Reproduce the grab point,
   activation and release. Keep the lights and toolbar controls independent.
   Check the sidebar over a changing wallpaper and make the window recoverable.
2. [x] **Resize.** Measure all four edges and corners, minimum size and toolbar
   compression. Keep the opposite anchor still. Test pointer capture, cancel,
   viewport changes and reset on a small canvas as well as a desktop.
3. [x] **Sidebar.** Measure divider hit area, width limits, collapse and
   restoration in both directions. Keep the preview, inspector and exported
   preset consistent. Match any native transition and respect reduced motion.

## P1 · Window management

4. [x] **Stacking and focus.** Reproduce two overlapping windows, front-to-back
   ordering, inactive controls, shadows and sampling at the overlap.
   - [x] Record the two-window Finder reference in the VM.
   - [x] Add the second window to the Playground and compare both orders.
5. [x] **Window controls.** Capture the traffic lights, opening and dismissal.
   Define reversible actions inside the preview and a way to reopen the window.
   Keep browser and OS windows untouched.

## P2 · A second consumer

6. [x] **System Settings.** Build a second empty shell with the shared parts.
   Keep app-specific toolbar layouts in each example. Check which interaction
   options belong in the reusable component before expanding the public API.

## Verification and handoff

Compare native and rendered frames with the same scale, size and backdrop.
Check light and dark, mouse and keyboard, a narrow layout, long titles, and
the return to Popover. Verify that the preview stays usable after interruption
and does no continuous work at rest. Record browser and VM coverage, known
differences, and the next unchecked step. Mark local verification separately
from a deployed version.

### 2026-12-16 · Finder reference, macOS 27.2 at 2×

- The title, empty toolbar space and space beside the lights move the window.
  The back control and blank document do not. Other windows can attract an
  edge, so the single-window measurements use an isolated grid backdrop.
- Four edges and four corners leave the opposite edge or corner fixed.
  At the right edge, 4 pt inside worked and 7 pt inside did not. Minimum
  size was 316 × 252 pt without the sidebar and 487 × 252 pt with 171 pt of
  sidebar. A 604 pt sidebar stopped a 920 pt window from shrinking further.
- At 920 pt wide the divider ranged from 118 to 604 pt. Crossing roughly
  half the minimum collapses it without animation. Reversing the gesture
  restores it. After release, Show Sidebar restores the pre-drag width.
  The View menu transition took about 0.23 s. At minimum width the left
  edge moved out to make room for the restored sidebar.

### 2026-12-16 · P0 in the local Playground

- Chromium and WebKit passed actual title, sidebar, control and edge drags,
  direction reversal, capture loss, Escape, keyboard movement and resizing,
  reduced motion, scene changes and reset. Chromium touch emulation passed
  moving, resizing, cancellation and divider collapse.
- Restoring the sidebar from a 316 pt window grew the frame to 487 pt.
  Hiding it again left the larger window intact. The width slider and JSON
  followed the divider. Window placement stays local to the preview.

- Safari in the VM used the same 1120 × 660 pt grid and 2× scale. The default
  frame and both minimum widths matched Finder. The two title-area drags
  finished within 2 pt of their reference positions. The divider stopped at
  118 and 604 pt. Showing the sidebar at minimum size preserved the right
  edge when there was room to the left. No sharp grid lines showed through
  the sidebar in the 58 frames checked before, during and after a move.
- In Safari with the full editor, selected Window, moved and resized the
  frame, then dragged the sidebar from 171 to 255 px. The inspector tracked
  the split. Reopening restored 255 px and Reset returned it to 171 px.
- On the local site, checked light and dark, long titles, switching scenes,
  Reset and CSS/JSON output. All 11 locale routes returned the correct home
  links. Chromium and WebKit both fit all 825 tested canvas widths from
  296 through 1120 px.
- A change in canvas size, scrolling, loss of focus or Escape cancels a
  drag. A second finger cannot take it over. Grabbing a divider as it opens
  starts from the visible split. If the outer frame also grows, it accepts
  a new grab once the edges settle.
- Tested a keyboard-only export of an inactive frame, dragging the split
  at the bottom of a scrolled page, and restoring the sidebar after changing
  viewport size in both directions. Returning to desktop preserves the
  placement and preferred width. Touch coverage used browser emulation.

### Intentional differences

In windowed mode the Playground keeps an 8 px margin so all edges remain
reachable. It relaxes size limits for small screens and widens the touch
targets. The sample toolbar groups have no actions. The Playground owns
gestures and window management. The library's default lights remain
decorative. The optional `lights` slot lets a host supply its own controls.

### Repeat the checks

1. Run `node --test playground/*.test.mjs` with a Node version
   that can import TypeScript. Install WebKit once with
   `npx playwright install webkit` and run `npm run test:browser`.
   Then run `npm run playground` and open
   [the local Window scene](http://127.0.0.1:4173/#window).
2. Move the frame across Grid, shrink it from each edge and corner, and
   reverse a drag past a limit. Cancel with Escape and repeat while changing
   the viewport. Check that the next gesture starts at the visible frame.
3. Collapse and reopen the sidebar, then repeat from a 316 pt frame. Check
   the divider against the inspector and exported width. Toggle appearance,
   use Reset and switch to Popover and back. Keep both content areas empty.
   Also try collapsing on a 390 × 800 viewport scrolled to the bottom.
   With a manually placed 316 × 400 frame, switch to a narrow viewport,
   show the sidebar and return to desktop. Expect height 400, the previous
   right edge if space permits, and the remembered split.
4. Open [Stack](http://127.0.0.1:4173/#stack). Hold down on the exposed
   Documents page and check that it covers the Archive lights before you
   release. Raise Archive by dragging its exposed lower corner. Make the
   sidebars different widths, then check Export in both orders. Click the
   wallpaper and verify both frames dim without changing places. Recover a
   covered window with **Front**. Reset should restore Archive in front.
5. Press the rear red button and release outside. Try yellow, restore from
   the thumbnail, then dismiss both windows. Check that both can be brought
   back in either order. Repeat by keyboard. Check green and Escape, then
   Option-click green twice without moving the window. Interrupt a resize
   with yellow and reverse a fold before it reaches the thumbnail. Repeat
   with reduced motion enabled.
6. Open [Settings](http://127.0.0.1:4173/#settings). Resize from the top
   and bottom. Check Shift + Up and Down with focus on the frame. Click
   green twice, with and without Option. Repeat with a horizontal drag
   between clicks. The frame should stay at full height after the drag.
   Enter text, edit it with the arrow keys and switch to Popover and back.
   Check that Export includes
   the displayed sidebar width and omits the search text. Clear with
   Escape and with the clear button. Reset should restore the initial frame.
7. In the site checkout run `npm run sync:playground` and `npm run build`.
   Check `#window`, `#stack` and `#settings` on the local production server at
   `/duoglass` and `/zh-hans/duoglass`.

### P1 reference

Two empty Finder windows were recorded over the same grid. The following
coordinates are in points from the grid's top left and exclude shadows.

| Window | Left | Top | Width | Height | Sidebar |
| --- | ---: | ---: | ---: | ---: | ---: |
| Documents | 44 | 52 | 731 | 383 | 169 |
| Archive | 335 | 177 | 738 | 377 | 169 |

- Clicking the front document preserved both frames. Pressing on an exposed
  area of the rear document brought it forward before mouse-up. Neither
  window moved. In the overlap the front document covered the rear lights.
- Only the active window had colored lights and a stronger shadow. With
  Archive in front, its sidebar picked up less color over the white document
  than over the exposed wallpaper. Compare both parts of the same sidebar.
- This VM revealed the desktop on a wallpaper click. Clicking again restored
  both frames in the same order with neither active. Keep the OS desktop
  action separate from the Playground's focus behavior.

### 2026-12-16 · P1 step 4 in the local Playground

- **Stack** starts with the two frames above. A primary press raises a frame
  immediately, including when the same gesture moves it or adjusts an edge
  or divider. Each window keeps its own split and appearance edits. Export
  follows the front window. The single-window preview keeps its own layout.
- In the VM, Safari used the 1120 × 660 pt grid at 2×. Matched both stacking
  orders, the press before release, the dimmed pair and the change in shadow.
  Archive's sidebar picked up the wallpaper below Documents and was nearly
  neutral over its white page. Checked both light and dark appearances.
- Checked 857 frames of a Safari recording through two moves and several
  changes of focus. Four fixed samples inside the sidebars stayed below one
  grayscale level of grid contrast, compared with about 26 on the exposed
  grid. At a fifth sample the moving bottom edge crossed the measurement
  line. Inspection showed the frame and its shadow crossing the sidebar.
- In the full Safari editor, adjusted Documents to 220 px and Archive to
  129 px using their exposed dividers. Verified the widths in CSS and JSON
  after switching with **Front**. Reset returned the split to 169 px.
- Chromium and WebKit checked long titles, keyboard focus, pointer capture,
  cancellation, sidebar controls, exported presets, scene history and all
  825 stage widths from 296 through 1120 px. Both the picker and Tab
  followed by Enter or Space could raise a fully covered window.
  Checked direct entry at
  `#stack` in all 11 locales and followed the English and Chinese home links.
  Chromium touch emulation also covered two fingers and simultaneous mouse
  and touch input. Physical touch hardware remains untested.
- At 1590 × 894 and 2×, compared the Window and Popover canvases with the
  published P0 assets. Seven matching views in each browser had no changed
  pixels. The inspector now has a third scene button.

### 2026-12-16 · Step 5 reference, macOS 27.2 at 2×

- The three centers are 26, 49 and 72 pt from the left, 26 pt down.
  Hovering the group shows all three marks. Pressing red and releasing
  outside cancels. Closing or minimizing the rear window leaves the front
  window in place. Restoring from the Dock brings the restored frame forward.
- **Close.** The frame fades and contracts slightly around its center over
  about 0.1 s. Reopening the same folder preserves its bounds. The first
  visible frame was already opaque at about 98% size. It settled with a
  small overshoot in about a quarter second.
- **Minimize.** With the Dock at the bottom, the lower edge starts bending
  first. The top begins to descend about a quarter of the way through the
  roughly 0.45 s motion. The two sides curve toward the thumbnail. Restoring
  follows the same path in reverse.
- **Green.** Entering and leaving full screen took about 0.4–0.45 s. Moving
  to the top revealed the lights with yellow disabled and the green arrows
  pointing inward. Option changed green to a plus. With Option held through
  release, the 920 × 436 pt frame fitted the empty folder at about 486 × 252
  pt, keeping the top left fixed. A second Option-click restored the original
  frame. Each resize took about 0.35 s.
- Moving the fitted Finder window by its title changed the result of the next
  Option-click. It stayed at the new position and small size. Without that
  intervening drag, Option-click restored the previous dimensions.
- When both windows were inactive, closing or minimizing the one in front
  left the other dim. Restoring the minimized window made it active again.

### 2026-12-16 · P1 step 5 in the local Playground

- In Safari in the VM, used the same 1120 × 660 pt grid at 2×. Compared
  the lights, red fade and reopening, the two-stage curve into the thumbnail,
  restoration, full screen and Option-fit. The preview fits to 487 × 252
  with its 171 px sidebar. VM recordings dropped some frames, so they
  establish the path and order of the motion but cannot verify a frame rate.
- In the full Safari editor, moved the full-screen divider from 171 to 222 px.
  CSS and JSON both exported 222 px and the 16 px windowed radius. Escape
  closed Export first and exited full screen on the next press. Reopening
  kept the split. Dismissing an inactive front window left its sibling dim.
  With both windows gone, Export was disabled and both return buttons worked.
- Chromium and WebKit covered keyboard and pointer actions, reduced motion,
  restoring during a fold, changing the viewport mid-gesture and dismissing
  a window while its sidebar or fitted size was changing. A press released
  over a different light cancels. Touch checks used browser emulation.
- Compared ten matching canvas states per browser at 1590 × 894 and 2×
  against the local step 4 build. The single window, both stacking orders
  and Popover had no changed pixels at rest.
- Checked 24 empty canvas views in Chromium and WebKit with a mouse or
  emulated touch. Hiding the dismissed frames with `display: none` for the
  comparison changed no pixels after the animations settled.
- **Check the moving outline too.** In dark Stack over Iris, minimize Archive
  and restore it. Chrome was filtering the entire bounding box outside the
  curve. The sidebar now masks its backdrop with the same outline used for
  hit testing. At 1051 × 914 and 2×, compared 28 positions in each direction
  with an identical frame that had only the moving sidebar filter disabled.
  Outside the curve, excluding a 2 px margin, the largest channel difference
  was 3 out of 255. Checked the sidebar and shadow in Safari in the VM over
  dark Iris and a light grid. Also checked simultaneous folds and hit testing
  in Chrome, WebKit and Firefox.
- **Check Escape on the window.** Click the exposed part of Documents in
  dark Stack. Press Escape twice, then drag the title and cancel with Escape.
  In Safari in the VM, each 2038 × 1182 crop matched the one taken before
  its gesture, pixel for pixel. Also checked the divider, edge resize and
  focus transfers to and from the shelf. An ignored key during a drag leaves
  the ring hidden. After release, an arrow key moves the frame and shows it.
- **Check keyboard entry.** In Safari, use Command-L and return from the
  address bar with Tab or Option-Tab. The first focused window should have
  a ring even when only Tab's keyup reaches the page. After clicking a
  window, switch browser tabs and back with Control-Tab and Control-Shift-Tab.
  Releasing Control before or after Tab left the window without a ring.
  Right-clicking another target and dismissing the menu with Escape did too.
  Control-clicking the same keyboard-focused window or green button kept
  its existing ring when the menu closed.
- **Check green with both input methods.** Clicking green moves focus to
  the window so a hidden button cannot take Enter or Space. Pressing Escape
  restores the window without a ring. Tab to green, press Enter or Space,
  then Escape. Keyboard focus should stay visible on green. Verified both
  paths and Option-click followed by Option-Enter in Chrome, WebKit and Firefox.
- Full screen fills only the preview. The two return buttons on the wallpaper
  stand in for reopening a folder and restoring from the Dock. The green
  button's delayed tiling menu and system-wide window actions are outside
  this step. No file operations, OS windows or desktop spaces are controlled.

### 2026-12-16 · P1 in production

- The hosted Playground serves the same JavaScript and stylesheets as
  the site snapshot. Chromium and WebKit opened Stack in all 11 locales.
  Both exported the front window as JSON and followed the home link from
  the English and Simplified Chinese previews.
- In WebKit, the 2038 × 1182 crop of Documents in front matched the local
  build and stayed identical after Escape. Also checked drag cancellation,
  full-screen exit, minimize and restore, and keyboard navigation.
- [x] **WebKit startup.** A repeat run hit a blank editor when the script
  accessed the dark stylesheet before it was available. Delaying `dark.css`
  by 270 ms reproduced the failure locally with both site snapshots
  (`7e0fb3f` and `64ddf50`), on a cold load and after cache revalidation.
  Delaying `main.css` instead produced incorrect inspector values.

### 2026-12-21 · Startup in the local Playground

- Mount after the document has loaded both stylesheets. Apply the selected
  appearance before reading presets. A failed request offers a retry that
  preserves the scene in the URL. Opening the build from disk still works
  when the browser restricts access to stylesheet rules.
- Delayed each stylesheet by 270 ms in turn. Checked both appearances,
  theme changes, initial slider values and JSON in all four scenes in
  WebKit, Chrome and Firefox. All 96 loads passed, including 48 with a
  revalidated stylesheet. Also tested HTTP 503 and retry for each file.

### 2026-12-21 · System Settings reference, macOS 27.2 at 2×

- The reference frame measured 740 × 625 pt with a 232 pt sidebar and
  a 52 pt toolbar. The 212 × 28 pt search field started 10 pt from the
  left and 61 pt from the top. Back and forward share one toolbar group.
- Moving the title area preserved the grab point. Dragging either horizontal
  edge changed the height down to 470 pt. The width and sidebar stayed
  fixed. Green toggled the available height with and without Option.
- Green took a 612 pt window to 918 pt and back. After moving a full-height
  window horizontally, green left it at 918 pt. Repeated the move in the
  other direction with Option held for both clicks and got the same result.

### 2026-12-21 · P2 in the local Playground

- **Settings** uses the same `Window`, sidebar, toolbar, group, content and
  `lights` slot as Finder. The host owns the search field, draggable edges,
  green button behavior and placement. These differ between the two
  examples, so the reusable frame needs no new interaction props.
- Compared Safari and the reference over the same 1120 × 660 pt grid at
  2× in light and dark. The search field and split aligned. Mean channel
  values in the empty part of the field differed by about one level or
  less on a 0–255 scale. The light sidebar was slightly warmer. The
  example leaves both navigation arrows dim and the page empty.
- In Safari, moved and resized the frame, toggled full height, minimized,
  closed and reopened it. Checked the search field and both export formats
  in the editor. Search text stays local across scene changes. Reset
  clears it. The shell has no settings data or search results.
- On the 660 pt stage, green filled the available 644 pt and then restored
  the earlier size. A horizontal move at full height cleared that restore
  size, matching the VM. Green and Option-click both kept the frame at full
  height. After dragging an edge to shorten it, the next pair of clicks
  returned to the new height. Arrow keys follow the same rule.
- WebKit, Chrome and Firefox covered keyboard and pointer input, capture
  loss, interrupted gestures, reduced motion, scene history and restore
  after viewport changes. The frame and field fit all 825 canvas widths
  from 296 through 1120 px. Narrow layouts relax the desktop dimensions.
  Touch coverage used Chrome emulation. Offscreen browser captures can
  render the backdrop differently from Safari in the VM.
- Compared ten resting views per browser against P1 at 1590 × 894 and 2×.
  Popover, Window and both Stack orders had no changed canvas pixels.
  A local ten-second Chrome drag sample measured a 95th percentile frame
  interval of 16.8 ms for P1 Window and 16.7 ms for both current shells.
  No animation loop remained at rest.

### 2026-12-21 · P2 in production

- The preview and production JavaScript and both stylesheets matched the
  local build. WebKit, Chrome and Firefox each opened Settings in all 11
  locales, exported the displayed sidebar width and excluded search text
  from JSON. Followed the English and Simplified Chinese home links in
  both directions and switched through Window, Stack and Popover.
- Verified green and Option-click before and after a horizontal drag or
  arrow key in both appearances. All 24 cases kept the moved window tall
  and restored a newly resized window to its new height. Also checked
  Finder fit, capture loss, interrupted minimization and narrow layouts.
