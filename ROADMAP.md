# DuoGlass roadmap

Build a complete web recreation of DuoUpdater and an open-source collection
of macOS-style components that other applications can use independently.
Each milestone advances both projects.

**P10 · [DuoGlass 0.3.0](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.3.0)** · [Installation and upgrades](docs/consumer.md) ·
[Component guide](docs/components.md) · [Desktop session](docs/updater.md#p9--desktop-session)

Install `@duoupdater/glass@0.3.0` from npm or download the release archive.
The [Playground](https://duoupdater.app/duoglass#components) groups the
examples by task and supports search by component or group name.

## P3–P9 · Settings and desktop windows

Open the gear in the [DuoUpdater demo](https://duoupdater.app/) at desktop
width. The [site](https://github.com/jizhi0v0/duo-updater-site) owns the
application state and sample data.

| Stage | Home page | [DuoGlass APIs](docs/components.md) |
| --- | --- | --- |
| P3 | Move, resize, tile, minimize, close and reopen a settings window. | Window controls, controlled surface and layout |
| P4 | Browse 13 pages in three groups, search and reveal a result. | Sidebar list, search field, toolbar buttons and sidebar toggle |
| P5 | Edit all 14 controls on General. | Form groups, rows, checkboxes, glass pickers, help tooltips and stepper |
| P6 | Edit a suggestion board and decide where to keep backups. | Menus, popovers, sheets and alerts |
| P7 | Edit preferences across all 13 pages and search for individual controls. | Native text fields and segmented controls |
| P8 | Search the app list, read notes and simulate updates and restores. | Tab strip, source list, progress bar and ring, detail pane |
| P9 | Open auxiliary windows, cycle focus, inspect shared history, quit and relaunch. | Window ordering, activation, dismissal and restoration |

See the [measurements and checks](docs/updater.md). The site pins the
0.3.0 npm archive in its `vendor/` directory.

## Shipped in 0.2.0

| Stage | Live in the Playground |
| --- | --- |
| P0 | [Window](https://duoupdater.app/duoglass#window) · Move, resize and adjust the sidebar |
| P1 | [Stack](https://duoupdater.app/duoglass#stack) · Focus, stacking, traffic lights and transitions |
| P2 | [Settings](https://duoupdater.app/duoglass#settings) · Empty System Settings shell, vertical zoom and search field. Also fixed WebKit startup. |

Keep these [reference scenes and measurements](docs/window-interactions.md)
as regression baselines. The DuoUpdater settings window has its own sidebar,
toolbar and sizing behavior. Build it separately from the System Settings sample.

## Two tracks, one release cycle

**Native fidelity.** Measure each interaction on macOS before implementing
it. Reproduce the observed behavior even when it is surprising. For example,
moving System Settings at full height clears the previous restore size.
Check the same gesture in DuoUpdater before sharing that rule. Track visual,
motion and performance regressions from P3 onward.

**Application and components.** Build each feature in DuoUpdater Web using
DuoGlass primitives. Keep app data, icons, wording, update policies and
workflows in the application. Use synthetic data to simulate scans,
installations and system changes in the browser. Give each reusable component
a standalone example without DuoUpdater imports. Preserve plain HTML and CSS
where practical, with optional React components for composition and behavior.

## Milestones

| Stage | DuoUpdater Web | DuoGlass and native behavior to verify |
| --- | --- | --- |
| **P3 · Window foundations** | Open, move, resize and reopen the DuoUpdater settings shell. | Establish typography, spacing, colors, materials and motion. Extract shared window controls. Measure title-bar double-click, edge snapping, the green-button menu and zoom restoration. Check blur, refraction, corners and shadows during interrupted movement. |
| **P4 · Navigation and search** | Browse grouped settings pages, collapse the sidebar and locate a setting through search. | Build sidebar groups, selectable rows, search and toolbar buttons. Match keyboard navigation, selection, focus transfer, clearing, empty results and collapse animation. |
| **P5 · General** | Recreate the complete General page, including launch options, check frequency, concurrency and install routing. | Build grouped forms, labeled rows, descriptions, checkboxes, pickers and steppers. Verify defaults, conditional rows, numeric limits, key repeat, disabled states and long text. |
| **P6 · Menus and overlays** | Open contextual actions, help and confirmation flows from real settings controls. | Extend anchored menus and popovers. Add submenus, tooltips, sheets and alerts. Test edge placement, clipping, layering, dismissal, focus return and animation reversal. |
| **P7 · All settings** | Cover every settings page in the pinned native release, including search results that reveal a specific control. | Complete the control set, including switches and sliders where used. Verify scrolling, dependent values, navigation history and state across page changes. |
| **P8 · Main window and menu bar** | Complete the app list, menu bar, update details, progress, failure and retry flows. | Reuse list rows, selection, progress indicators and detail surfaces. Check large-list scrolling, changing content under glass and interruption during updates. |
| **P9 · Whole application** | Move between the menu bar, main window, settings and dialogs with shared application state. | Verify multi-window focus, shortcuts, close and reopen, concurrent actions and consistent state across surfaces. |
| **P10 · Open-source release** | Publish the complete web application as a working reference for consumers. | Stabilize public APIs against real usage. Publish component documentation, independent examples, interactive Playground controls and the regression suite. Validate installation and upgrades from a clean consumer project. |

## Completion criteria for every stage

1. **Record the reference.** Pin the DuoUpdater release and macOS version.
   Capture native layout, gestures and intermediate states at a known scale,
   appearance and backdrop. Keep private captures and machine details local.
2. **Build and integrate.** Exercise each component in the application and
   separately in the Playground. Extract only behavior that consumers share.
3. **Compare and refine.** Match geometry, typography and materials at the
   same viewport and data. Check hover, press, selection, focus, inactive
   and disabled states. Compare motion timing, easing, reversal and cancellation.
4. **Test regressions.** Cover Safari on macOS, Chrome and Firefox, light and
   dark appearances, keyboard and pointer input, narrow layouts, long text,
   reduced motion and reduced transparency. Compare frame times with the
   previous build and check for continuous rendering at rest.
5. **Review and ship.** Run independent code review, resolve verified issues
   and rerun affected checks. Update examples, API docs and regression tests.
   Verify the packaged library in a consumer and the deployed demo. Record
   local and production results separately, including remaining differences.

## P3 reference checklist

- [x] Pin the native release and inventory the settings pages and General
  controls. Use the reference screenshot for layout and the running app for
  interaction details. Record any differences between versions.
- [x] Measure window bounds, minimum size, sidebar width and collapse behavior,
  toolbar placement and active and inactive materials in both appearances.
- [x] Compare title-bar and traffic-light actions in DuoUpdater, Finder and
  System Settings. Record which actions depend on macOS preferences.
- [x] Build the shell from the existing window parts, test interrupted gestures
  and rerun the P0–P2 and Popover baselines before moving to P4.
