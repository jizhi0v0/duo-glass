# DuoUpdater Web · P3–P9

Open the gear in the menu bar demo in the matching
[DuoUpdater site checkout](https://github.com/jizhi0v0/duo-updater-site#interactive-menu-bar-demo).
The site assembles the settings window and owns the icons, search catalog,
preferences and policy text. The [local Playground](../README.md#playground)
shows [individual components](components.md) with sample data. The empty
[System Settings shell](window-interactions.md) remains a separate reference.

The desktop demo keeps preferences in memory until reload. It never reads
installed apps or changes the visitor's system. The App Store, sign-in,
scheduling, launch and install settings describe simulated choices.

## P3 · Window reference

Measured the signed [DuoUpdater 0.5.50 (182)](https://github.com/jizhi0v0/duo-updater/tree/v0.5.50)
release on macOS 27.2 (26B123). Compare English at 2×, blue accent, 100%
browser zoom, in light and dark appearances. Use the same diagnostic grid
behind both windows, with Homebrew absent for the matched comparison.
Keep captures and machine details local.

| Measurement | Points relative to the frame |
| --- | --- |
| Initial and minimum frame | 680 × 492 and 660 × 492 including the toolbar |
| Sidebar and toolbar | Fixed 212 wide, toolbar 52 high |
| Sidebar toggle center | x = 186 expanded, x = 115 collapsed |
| Toolbar title origin | x = 232 expanded, x = 152 collapsed |
| Search field | (10, 60), 192 × 24 |
| First page row | (10, 111), 192 × 32 |
| General intro and first card | (236, 70) and (236, 136), both 420 wide |

The sidebar resisted divider drags. Its toggle stayed visible. On the
reference Mac, green, Option-green and a title double-click filled the
desktop between the menu bar and Dock. Repeating the action restored
the earlier bounds. Dragging a filled window away kept its size. Green
then filled it again. Finder offers full screen or content fit. System
Settings changes height. Double-click and automatic tiling depend on
macOS preferences. In this configuration a pause at the left edge left
the window partly offscreen.

The delayed green menu offers four sides and Fill. The web desktop
reserves an 8 px gutter for a fitted window, respects the minimum on tiles
and keeps part of a moved title bar reachable. At that limit, resizing
stops before it would move the opposite edge. Arrangements requiring
multiple windows are disabled. The site restores a minimized window
from the lower right and reopens a closed one from the gear.

The native sidebar softened the grid without a clear displacement at
the rim. The window uses CSS backdrop blur, continuous corners where
supported and a shadow. The scrolled form passes under a blurred toolbar.
The web timings are 230 ms for sidebar changes, 350 ms for fill, 450 ms
for the fold, 110 ms for close and 250 ms for open. They approximate
the reference. A second action can reverse a fold or fill. Escape, lost
pointer capture, blur and canvas changes cancel a drag.

## P4 · Navigation and search

| Group | Pages in order |
| --- | --- |
| App | General, Automatic Updates, Notifications, Backups, Storage, Folders, Updates |
| Accounts | GitHub, Alcove, Xcode, Remote Hosts |
| Library | Ignored, Diagnostics |

The sidebar takes a subtle tint from the selected page near the top,
fading toward the bottom. Switch between Automatic Updates and
Notifications to see the change from teal to red. The tint transitions
over 280 ms when motion is enabled.

The field takes focus on opening with the sidebar visible. Search matches
localized page names, descriptions, aliases, settings and card titles.
The web catalog includes 44 setting entries plus three synthetic app
results for Lumen and Orbit. Tab moves from search into the results.
Up and Down move through enabled rows. Home and End reach the extremes.
Escape clears the query. The clear button keeps the field focused.

Try `TestFlight` and choose its result. The query stays in the sidebar.
The detail pane opens General, scrolls to the row and highlights it.
Repeat with `Check up to` and change the stepper. The result title
follows the value. Collapse and reopen the sidebar to recover the query.
At narrow widths the sidebar overlays the page. Arrow keys move between
rows. A click, Enter or Space activates the row and closes the overlay.
The other twelve pages use the controls described in [P7](#p7--all-settings-pages).

## P5 · General

| Group | Initial state for a fresh visit |
| --- | --- |
| Schedule | Launch at login off, every six hours, menu animation on, Dock icon hidden, app and command-line runtime tags on |
| After an update | Relaunch on |
| Concurrency | 12 apps, inclusive range 1–32 |
| Install routing | Full App Store download, always replace self-updating apps, Setapp background updates on, Homebrew fallback off, digest-only installs off, TestFlight off |

The five-minute schedule warns about GitHub rate limits for the signed-out
sample account. Manual checks hide the schedule notes. An installed copy
of Homebrew shows its schedule note even with zero updates. Hiding the
Dock icon moves the badge to the menu bar. App runtime tags and the check
animation also affect the menu. The App Store picker offers incremental
updates only for an existing incremental selection, as in the pinned build.
The sample starts on full downloads. Changing the vendor and TestFlight
pickers updates the descriptions.

The English schedule control measures about 159 × 24 points. The six
rows of its glass menu are 24 points high. The checked row lines up with
the field unless the desktop edge limits placement. Hovering another
row moves the highlight and leaves the check in place. Escape cancels a
mouse selection without adding a blue outline. Tab navigation keeps a
visible focus ring on the closed control.

The four info buttons show floating explanations. The native Setapp
popover measures 348 × 118 points in English, plus a curved pointer.
The web demo uses the same 320-point text column and 14-point padding
where space permits. Click to keep reading, or preview the explanation
by hovering or focusing the button. The row and scroll position stay put.
With motion enabled the bubble expands from its pointer and shrinks back
toward the icon on dismissal. The menu fades in place. Test both by
reopening partway through dismissal.

Holding a stepper arrow makes an immediate change, then repeats at 100 ms
intervals after 450 ms. A roughly one-second hold up and down on the same
Mac gave 12 → 19 → 12 in the native window and Safari. Keyboard repeat
comes from the browser. Home and End reach the limits.

## Local verification · 2026-12-21

- Checked the desktop demo in Safari 27.2 on macOS and automated Chrome,
  WebKit and Firefox. Compared active and inactive materials in both
  appearances. Exercised move, resize, green, menu tiling, minimize,
  restore, sidebar collapse, search and General. Checked rapid reversals,
  focus transfer, disabled controls, bounds and long translations.
- Used production builds for the 11 locales with desktop and narrow layouts.
  Tested the mobile and script-free fallback, real download action and
  release lookup failure. Tested Homebrew present with and without updates
  and absent. The initial menu matched the old build in English, German
  and Simplified Chinese with the same displayed version.
- In Chrome at 2×, sampled ten seconds per gesture. Window drag p95 went
  from 16.8 to 16.7 ms. The component example measured 16.7 ms. Menu
  scrolling went from 16.8 to 16.7 ms. General scroll and resize measured
  16.8 and 16.7 ms. No ongoing frame callbacks or running animations
  remained in the idle desktop sample.
- Installed the packed library in CSS-only and React 18 and 19 consumers.
  Checked types, server rendering, hydration and restoration in all three
  automated browsers. Run `node --test playground/*.test.mjs` and
  `npm run test:browser` here, then `npm run test:settings` in the site.
  Use its [test instructions](https://github.com/jizhi0v0/duo-updater-site#settings)
  for browser and URL overrides.

### Remaining visual and platform differences

Font rendering and SVG icons vary by platform. Older browsers without
the Popover API retain the native select. Headless WebKit and Firefox
screenshots omitted backdrop blur visible in their macOS windows. Safari 27.2
in this environment did not report the system Reduce Transparency setting
through the media query. Chrome emulation verified the solid surfaces and
reduced-motion behavior. The phone layout keeps the existing static figure.
Touch checks used browser emulation.

## P6 · Contextual actions and confirmations

The signed 0.5.50 (182) reference on macOS 27.3 (26C62), English, 2×,
dark appearance, opens a 1080 × 640 suggestion sheet with 20 pt insets,
10 pt column gaps and focus in the filter. Right-clicking an eligible
app offers the other two destinations. Down selects the first one.
Escape closes the menu first and the sheet second. The web board uses
the same dimensions where space permits. On the home page the 976 × 650
workspace and an 8 px gutter limit it to 960 × 634. Narrow boards scroll
horizontally. The browser's modal backdrop covers the whole document.

Open Automatic Updates and enable it to try the guide. Click, Command-click
or Shift-click to select, then drag or use the context menu. Only Apply
saves the draft. Inspect a category with the info button. The menu bar
row's Automatic Updates submenu shares the saved choice. The examples use
synthetic classifications and a manual App Store row.

Backups starts with two example copies. Choose the backup disk, cancel
the move, leave copies locally or move them. Clean Up lists individual
copies and recalculates the selection total. All changes stay in memory.
No system file picker, external storage access or deletion occurs.

The guide and Escape sequence were checked against the native application.
The disk confirmation is based on the pinned source. No real disk migration
was initiated. Sheet timing and translucency are approximations. The phone
layout retains the static figure.

## P7 · All settings pages

The 0.5.50 (182) reference on macOS 27.3 (26C62), English, dark, 2×
had an 868 × 854 frame. A local comparison fixture enlarged the desktop
to fit that frame. At 100% zoom the notification card began at (236, 149)
on the web and (236, 150) in the app. The first Updates card began at
(236, 128) and (236, 129). The sidebar stayed 212 wide. The add-host
sheet is 510 wide with 20 px insets and 12 px field gaps. Its height
depends on the locale and the status message. General retains the earlier
27.2 baseline. The embedded desktop continues to constrain window sizes.

Check these flows in a local site build with the packed library.

- Search for Release channel, pick the setting, and clear the search.
  The page stays on Updates. The native sidebar has no separate Back or
  Forward buttons. Storage → Manage opens Backups and clears the query.
- Compare notification counts, clear example caches, move backups and
  add a folder twice. Search for Lumen, remove one rule and check the other.
- The pinned app uses checkboxes, text fields, popup menus and a segmented
  control here. Try the independent Text field and Segmented control
  examples in the Playground. Test arrow keys and disabled choices.
- The host editor, account editors, helper, diagnostics and software
  updates operate on examples. Text representing a token or license is
  read-only. Check an example host, change its address and check again.
  Cancel the nested confirmation, then finish an edit and remove it.
- Pick an Xcode version, switch pages mid-download and return. Try
  cancellation in an older group, an archive-only download and the
  sign-out confirmation. A finished Install adds a copy to Ignored.
  Removing its rule keeps the copy. A downloaded archive has its own
  help button and leaves Ignored unchanged.

The sample fixtures, versions, storage paths and responses are illustrative.
System permissions, installers, file choosers, external links inside these
workflows and sign-in are local simulations. The browser does not read a
real token, inspect a machine or perform remote commands. The native
comparison was read-only. Colors, shadows, icon art and type metrics differ
between browsers and SwiftUI.

## P8 · Menu and workbench

The reference is DuoUpdater 0.5.50 (182) on macOS 27.3 (26C62).
At 2× in English, dark appearance, the 1728 × 1083 window had a
335.5 pt divider. The tabs started at (10, 60) and measured 316 × 47.
The search field measured 312 × 24 at (12, 117). The sidebar toggle
was centered at (310, 26), the title began at x = 356 and the 72 × 36
action group ended 8 pt from the right edge. At a 336 CSS pixel split
the browser matched these positions within a pixel. The default window
is 900 × 600 with a 280 pt sidebar adjustable from 260 to 340. A
narrow desktop uses an overlay sidebar.

For the matched empty state, search for `duo-workbench-check-999`.
Expect an empty list and a prompt to select an app. Escape clears the
field without leaving it. Down while editing stays in the field.
Navigate the list with the keyboard, scrub tabs and drag the split.
Check the selected app after switching tabs, changing sort order and
following a link from the menu. Dragging across tabs previews them until
release. A single row change settles after 120 ms, repeated changes
within half a second after 400 ms.

For the queue, begin one update and then Update All. Cancel All leaves
the first job running. Cancel an individual download in the other window.
Check the failure and retry examples, the finishing stage, and a timer
jump past completion. With backups enabled, restore the previous version
and verify its update becomes available again. Use the sidebar's CLI tab
to update a single tool. Verify the menu's group count changes. The Remote
tab shows read-only packages for example hosts configured in Settings.

The web demo uses example release notes and package records. The source
snapshot has no vendor dates. The version comparison shows metadata and
size, without inspecting bundle contents. The menu uses the curated
historical fixture, so the empty search is the direct same-data comparison.
The browser regression suite also covers a narrow German window. Private
app lists and unredacted native screenshots stay out of the projects.

## P9 · Desktop session

The window list, initial bounds and minimum sizes come from
[DuoUpdater 0.5.50](https://github.com/jizhi0v0/duo-updater/tree/v0.5.50/App/Sources).
The window stage fits the available page area. Each CSS pixel represents
one native point until the available height or width imposes a limit.

| Window | Initial size | Minimum size | Entry |
| --- | --- | --- | --- |
| DuoUpdater | 900 × 600 | 700 × 460 | Footer window icon or a row |
| Settings | 680 × 492 | 660 × 492 | Gear or Command-comma |
| Release Log | 520 × 620 | 460 × 420 | Footer timeline icon |
| Network | 1000 × 780 | 640 × 480 | Footer activity icon |
| What's New | 960 × 680 | 720 × 480 | Version and sparkle beside the app name |
| Report a Problem | 600 × 480 | 520 × 420 | A failed install's menu or Diagnostics |

The Settings height uses the measured minimum from P3. Compare the
Release Log with the [site screenshot](https://github.com/jizhi0v0/duo-updater-site/blob/main/public/screenshots/release-log-timeline.png)
for the title strip, segmented buttons, daily section and two-line rows.
The sample has detection dates only, so it cannot supply the exact time
of day shown for some entries in the reference.

1. Open three windows. Place the insertion point in a search field.
   Use F6 and Shift-F6 to rotate them. Raise a background window with a
   primary click. Drag the title bar and press Escape before release.
   Close and minimize in different orders. Check the focused control and
   selection in the exposed window, then restore a minimized window.
2. In a window with a search field, use Command-F or Control-F to find.
   Try Command-comma or Control-comma while the demo owns focus. Browsers
   can reserve keys, so all destinations have visible controls. A modal
   keeps shortcuts inside its own interaction. Browser close and quit
   shortcuts keep their normal behavior.
3. Compare the notes in What's New with the site's changelog. Choose a
   version, close the window and reopen. Switch Release Log to Patterns
   and back. Only records with exact publication times feed the grid.
4. Check Network after a scan, a failed transfer and a completed update.
   Filter the request log, export matching examples and clear the log.
   Download totals survive. Enable automatic updates and a schedule to
   populate Events. Check that manual scans never enqueue automatic jobs.
5. Start an app, tool or Xcode job. Quit from the menu. Dismiss the
   confirmation once, then choose Quit When Done. Stopping an automatic
   pass skips queued jobs and waits for any installation already applying
   changes. Relaunch the sample to check its saved versions and preferences.
   A page reload starts a fresh session.

The [window stack example](components.md#multiple-windows) contains no
updater state or icons. Run the site's `npm run test:desktop` against its
production build to check the integration. The browser demo uses local
timers and illustrative traffic. It has no access to system windows,
installed apps, host configuration or operating system permissions.
