# Desktop window interactions

Updated 2026-12-16 · [Published Playground](https://duoupdater.app/duoglass#window)

**Progress** · P0 is implemented and verified in the Playground and site
snapshot. P1 has a [two-window reference](#p1-reference). Next, reproduce
the two stacking orders in the Playground.

Use an empty Finder window as the reference. Keep the document and sidebar
empty while we work on the frame. Check each interaction in a macOS VM, then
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

4. [ ] **Stacking and focus.** Reproduce two overlapping windows, front-to-back
   ordering, inactive controls, shadows and sampling at the overlap.
   - [x] Record the two-window Finder reference in the VM.
   - [ ] Add the second window to the Playground and compare both orders.
5. [ ] **Window controls.** Capture the traffic lights, opening and dismissal.
   Define reversible actions inside the preview and a way to reopen the window.
   Keep browser and OS windows untouched.

## P2 · A second consumer

6. [ ] **System Settings.** Build a second empty shell with the shared parts.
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

The Playground keeps an 8 px margin so all edges remain reachable. It
relaxes size limits for small screens and widens the touch targets. The
sample lights and toolbar groups still have no actions. Dragging, resizing
and the divider live in the Playground. The public Window API is unchanged.

### Repeat the checks

1. Run `node --test playground/windowLayout.test.mjs` with a Node version
   that can import TypeScript. Then run `npm run playground` and open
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
4. In the site checkout run `npm run sync:playground` and `npm run build`.
   Check the local production server at `/duoglass#window` and
   `/zh-hans/duoglass#window`.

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

**Next step** · Recreate this pair in the Playground. Check that changing
the front window preserves both frames and that only the front window
samples the obscured window. Leave the lights decorative until step 5.
