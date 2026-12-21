export type Size = { width: number; height: number };
export type Bounds = Size & { x: number; y: number };
export const edges = ["n", "e", "s", "w", "ne", "se", "sw", "nw"] as const;
export type Grip = typeof edges[number] | "move" | "divider";
export type Adjustment = { bounds: Bounds } | { sidebarWidth: number };
type FinderTitle = "Documents" | "Archive";
export type WindowTitle = FinderTitle | "Settings";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const gutter = 8;

// Keep Finder's measured widths while a quarter of the stage is still
// available for staggering. Anchor the outer edges on smaller canvases.
function pairBounds(canvas: Size, title: FinderTitle, minWidth: number): Bounds {
  const first = title === "Documents";
  const sx = Math.min(1, canvas.width / 1120);
  const sy = Math.min(1, canvas.height / 660);
  const width = clamp(Math.round(canvas.width * .75), minWidth, first ? 731 : 738);
  const margin = Math.min((canvas.width - width) / 3, (canvas.width - 1120 * sx) / 2 + (first ? 44 : 47) * sx);
  return {
    x: Math.round(first ? margin : canvas.width - width - margin),
    y: Math.round((canvas.height - 660 * sy) / 2 + (first ? 52 : 177) * sy),
    width, height: Math.round((first ? 383 : 377) * sy),
  };
}

// Finder reserves 316 pt for the document plus the visible sidebar.
// Relax these minima on a canvas too small for the default window.
export function windowLayout(
  canvas: Size, placement: Bounds | null, sidebar: boolean, preferred?: number, pair?: FinderTitle, fullscreen = false,
) {
  const width = Math.min(920, Math.round(canvas.width - clamp(canvas.width * .2 - 100, 32, 80)));
  const height = Math.min(436, canvas.height - 88);
  const right = canvas.width - gutter;
  const bottom = canvas.height - gutter;
  const minSidebar = clamp(width - 316, 96, 118);
  // On a very narrow stage, keep the divider clear of the traffic lights.
  const minMain = Math.min(clamp(width - 171, 160, 316), right - gutter - minSidebar);
  // With no sidebar the lights use 96 px of toolbar padding instead of 8.
  const frameMin = sidebar ? minMain + minSidebar : Math.min(316, minMain + 88);
  // Leave at least one toolbar height of travel on a short canvas.
  const minHeight = Math.min(height - 52, 252);
  const defaultSidebar = clamp(width - 222, 96, pair ? 169 : 171);
  const initial = placement ?? (pair && pairBounds(canvas, pair, minMain + defaultSidebar));
  const automatic = Math.max(width, minMain + minSidebar);
  const w = fullscreen ? canvas.width : clamp(initial?.width ?? automatic, frameMin, right - gutter);
  // Appearance changes and divider edits fit the existing frame. A hidden
  // sidebar keeps its preferred width so reopening can make room for it.
  const maxSidebar = w - minMain;
  const limit = sidebar ? maxSidebar : right - gutter - minMain;
  const sidebarWidth = clamp(preferred ?? defaultSidebar, minSidebar, limit);
  const minWidth = sidebar ? minMain + sidebarWidth : frameMin;
  const maxHeight = bottom - gutter;
  const h = clamp(initial?.height ?? height, minHeight, maxHeight);
  const x = initial?.x ?? Math.round((canvas.width - w) / 2);
  const y = initial?.y ?? Math.round((canvas.height - h) / 2);
  const bounds = fullscreen ? { x: 0, y: 0, ...canvas } : {
    x: clamp(x, gutter, right - w), y: clamp(y, gutter, bottom - h), width: w, height: h,
  };
  return { bounds, minWidth, minHeight, maxHeight, right, bottom, sidebarWidth, minSidebar, maxSidebar, defaultSidebar };
}

export type Layout = ReturnType<typeof windowLayout>;

// System Settings only resizes vertically. Preserve the measured split until
// a narrow canvas needs room for both the search field and navigation.
export function settingsLayout(canvas: Size, placement: Bounds | null, zoomed = false): Layout {
  const right = canvas.width - gutter;
  const bottom = canvas.height - gutter;
  const width = Math.min(740, right - gutter);
  const sidebarWidth = clamp(width - 232, 128, 232);
  const initialHeight = Math.min(625, canvas.height - 32);
  const minHeight = Math.min(470, initialHeight - 52);
  const maxHeight = bottom - gutter;
  const height = zoomed ? maxHeight : clamp(placement?.height ?? initialHeight, minHeight, maxHeight);
  const x = placement?.x ?? Math.round((canvas.width - width) / 2);
  const y = placement?.y ?? Math.round((canvas.height - height) / 2);
  return {
    bounds: { x: clamp(x, gutter, right - width), y: clamp(y, gutter, bottom - height), width, height },
    minWidth: width, minHeight, maxHeight, right, bottom,
    sidebarWidth, minSidebar: sidebarWidth, maxSidebar: sidebarWidth, defaultSidebar: sidebarWidth,
  };
}

// Finder grows to the left when the returning sidebar would squeeze the document.
export function restoreSidebar({ bounds, sidebarWidth, maxSidebar, defaultSidebar }: Layout, keepDefault = false): Bounds | null {
  const grow = Math.max(sidebarWidth, keepDefault ? defaultSidebar : 0) - maxSidebar;
  if (grow <= 0) return null;
  return { ...bounds, x: Math.max(gutter, bounds.x - grow), width: bounds.width + grow };
}

function changed(start: Bounds, next: Bounds): Adjustment | null {
  return start.x === next.x && start.y === next.y && start.width === next.width && start.height === next.height
    ? null : { bounds: next };
}

// Measure every delta from pointer-down so reversing at a limit doesn't drift.
export function adjust(start: Layout, grip: Grip, dx: number, dy: number): Adjustment | null {
  const { bounds, right, bottom, minWidth, minHeight } = start;
  const { x, y, width, height } = bounds;
  if (grip === "move") {
    return changed(bounds, {
      ...bounds,
      x: clamp(x + dx, gutter, right - width),
      y: clamp(y + dy, gutter, bottom - height),
    });
  }
  if (grip === "divider") {
    const value = start.sidebarWidth + dx;
    const sidebarWidth = value < start.minSidebar / 2 ? 0 : clamp(value, start.minSidebar, start.maxSidebar);
    return sidebarWidth === start.sidebarWidth ? null : { sidebarWidth };
  }
  const left = grip.includes("w") ? clamp(x + dx, gutter, x + width - minWidth) : x;
  const top = grip.includes("n") ? clamp(y + dy, gutter, y + height - minHeight) : y;
  const end = grip.includes("e") ? clamp(x + width + dx, x + minWidth, right) : x + width;
  const base = grip.includes("s") ? clamp(y + height + dy, y + minHeight, bottom) : y + height;
  return changed(bounds, { x: left, y: top, width: end - left, height: base - top });
}
