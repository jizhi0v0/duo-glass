/** Sheets can remain visible after the desktop scrolls out of view. Their
 * child menus and callouts must use the same visible area as the sheet. */
export function visibleArea(stage: Element | null, sheet: boolean, gutter: number) {
  const rect = stage?.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight;
  let left = Math.max(0, rect?.left ?? 0);
  let top = Math.max(0, rect?.top ?? 0);
  let right = Math.min(width, rect?.right ?? width);
  let bottom = Math.min(height, rect?.bottom ?? height);
  if (sheet && right - left < Math.min(300, width)) { left = 0; right = width; }
  if (sheet && bottom - top < Math.min(300, height)) { top = 0; bottom = height; }
  return { left: left + gutter, top: top + gutter, right: right - gutter, bottom: bottom - gutter };
}

const identity = (value: number) => value;

// Without the top layer a transformed dialog contains even fixed descendants.
// Convert both pointer and anchor positions into its scrolling padding box.
export function popupSpace(popup: HTMLElement, stage: Element | null, gutter: number) {
  const area = visibleArea(stage, !!popup.closest(".dg-sheet"), gutter);
  const host = popup.hasAttribute("popover") ? null : popup.offsetParent;
  if (!(host instanceof HTMLElement) || host.localName !== "dialog") return { ...area, x: identity, y: identity };
  const rect = host.getBoundingClientRect();
  const x = (v: number) => (v - rect.left) * host.offsetWidth / rect.width - host.clientLeft + host.scrollLeft;
  const y = (v: number) => (v - rect.top) * host.offsetHeight / rect.height - host.clientTop + host.scrollTop;
  return {
    x, y,
    left: Math.max(x(area.left), host.scrollLeft + gutter),
    top: Math.max(y(area.top), host.scrollTop + gutter),
    right: Math.min(x(area.right), host.scrollLeft + host.clientWidth - gutter),
    bottom: Math.min(y(area.bottom), host.scrollTop + host.clientHeight - gutter),
  };
}

// A transform can change a fixed popup's containing block without resizing
// anything. Observe the dialog only for the lifetime of the open popup.
export function observeDialog(popup: HTMLElement, observer: ResizeObserver, place: () => void) {
  const dialog = popup.closest("dialog");
  if (!dialog) return;
  observer.observe(dialog);
  const update = (event: Event) => { if (event.target === dialog) place(); };
  const events = ["transitionend", "transitioncancel", "animationend", "animationcancel"];
  for (const name of events) dialog.addEventListener(name, update);
  const changes = new MutationObserver(place);
  changes.observe(dialog, { attributeFilter: ["style", "class"] });
  return () => {
    changes.disconnect();
    for (const name of events) dialog.removeEventListener(name, update);
  };
}
