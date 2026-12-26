// On iPhone a pan moves client rects with the visual viewport. In
// Chromium they stay relative to the layout viewport. Convert client
// coordinates to fixed CSS coordinates using the two scroll origins.
export function clientOffset() {
  const view = window.visualViewport;
  return {
    dx: view ? view.offsetLeft + window.scrollX - view.pageLeft : 0,
    dy: view ? view.offsetTop + window.scrollY - view.pageTop : 0,
  };
}

/** Sheets can remain visible after the desktop scrolls out of view. Their
 * child menus and callouts must use the same visible area as the sheet. */
export function visibleArea(stage: Element | null, sheet: boolean, gutter: number) {
  const rect = stage?.getBoundingClientRect();
  // Fixed-position coordinates are relative to the layout viewport. A
  // pinch or software keyboard can leave just part of it on screen.
  const view = window.visualViewport;
  const x = view?.offsetLeft ?? 0, y = view?.offsetTop ?? 0;
  const width = view?.width ?? document.documentElement.clientWidth;
  const height = view?.height ?? document.documentElement.clientHeight;
  const { dx, dy } = clientOffset();
  let left = Math.max(x, rect ? rect.left + dx : x);
  let top = Math.max(y, rect ? rect.top + dy : y);
  let right = Math.min(x + width, rect ? rect.right + dx : x + width);
  let bottom = Math.min(y + height, rect ? rect.bottom + dy : y + height);
  if (sheet && right - left < Math.min(300, width)) { left = x; right = x + width; }
  if (sheet && bottom - top < Math.min(300, height)) { top = y; bottom = y + height; }
  return { left: left + gutter, top: top + gutter, right: right - gutter, bottom: bottom - gutter, dx, dy };
}

export function observeViewport(place: () => void) {
  const view = window.visualViewport;
  view?.addEventListener("resize", place);
  view?.addEventListener("scroll", place);
  return () => {
    view?.removeEventListener("resize", place);
    view?.removeEventListener("scroll", place);
  };
}

// Without the top layer a transformed dialog contains even fixed descendants.
// Convert both pointer and anchor positions into its scrolling padding box.
export function popupSpace(popup: HTMLElement, stage: Element | null, gutter: number) {
  const area = visibleArea(stage, !!popup.closest(".dg-sheet"), gutter);
  const host = popup.hasAttribute("popover") ? null : popup.offsetParent;
  if (!(host instanceof HTMLElement) || host.localName !== "dialog") {
    return { ...area, x: (v: number) => v + area.dx, y: (v: number) => v + area.dy };
  }
  const rect = host.getBoundingClientRect();
  const x = (v: number) => (v - rect.left) * host.offsetWidth / rect.width - host.clientLeft + host.scrollLeft;
  const y = (v: number) => (v - rect.top) * host.offsetHeight / rect.height - host.clientTop + host.scrollTop;
  return {
    x, y, dx: area.dx, dy: area.dy,
    left: Math.max(x(area.left - area.dx), host.scrollLeft + gutter),
    top: Math.max(y(area.top - area.dy), host.scrollTop + gutter),
    right: Math.min(x(area.right - area.dx), host.scrollLeft + host.clientWidth - gutter),
    bottom: Math.min(y(area.bottom - area.dy), host.scrollTop + host.clientHeight - gutter),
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
