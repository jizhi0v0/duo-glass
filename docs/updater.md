# DuoUpdater settings · P3–P5

Open the gear in the menu bar demo on the [DuoUpdater home page](https://duoupdater.app/).
The site assembles the settings window and owns the icons, search catalog,
preferences and policy text. The [Playground](https://duoupdater.app/duoglass#components)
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
The other twelve pages show a summary and selected hit. Their controls
are planned for P7.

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
