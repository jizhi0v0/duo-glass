export type Size = { width: number; height: number };
export type Bounds = Size & { x: number; y: number };
export const edges = ["n", "e", "s", "w", "ne", "se", "sw", "nw"] as const;
export type Grip = typeof edges[number] | "move" | "divider";
export type Adjustment = { bounds: Bounds } | { sidebarWidth: number };
export type Layout = {
  bounds: Bounds;
  minWidth: number;
  minHeight: number;
  maxHeight: number;
  right: number;
  bottom: number;
  sidebarWidth: number;
  minSidebar: number;
  maxSidebar: number;
  defaultSidebar: number;
  moveRange?: { left: number; right: number; bottom: number };
};
export type Tile = "left" | "right" | "top" | "bottom";
export type WindowSize = Size & { minWidth: number; minHeight: number; sidebarWidth: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const gutter = 8;

function changed(start: Bounds, next: Bounds): Adjustment | null {
  return start.x === next.x && start.y === next.y && start.width === next.width && start.height === next.height
    ? null : { bounds: next };
}

// Measure every delta from pointer-down so reversing at a limit doesn't drift.
export function adjust(start: Layout, grip: Grip, dx: number, dy: number): Adjustment | null {
  const { bounds, right, bottom, minWidth, minHeight } = start;
  const { x, y, width, height } = bounds;
  if (grip === "move") {
    const limits = start.moveRange;
    return changed(bounds, {
      ...bounds,
      x: clamp(x + dx, limits?.left ?? gutter, limits?.right ?? right - width),
      y: clamp(y + dy, gutter, limits?.bottom ?? bottom - height),
    });
  }
  if (grip === "divider") {
    const value = start.sidebarWidth + dx;
    const sidebarWidth = value < start.minSidebar / 2 ? 0 : clamp(value, start.minSidebar, start.maxSidebar);
    return sidebarWidth === start.sidebarWidth ? null : { sidebarWidth };
  }
  // A moved edge can start outside the canvas. Allow it to move back
  // incrementally without snapping it in on the first resize of either axis.
  const maxWidth = right - gutter;
  const leftLimit = Math.min(x, Math.max(gutter, x + width - maxWidth));
  const rightLimit = Math.max(x + width, Math.min(right, x + maxWidth));
  // Keep the same grip visible as during a move. Stop the dragged edge at
  // that limit so the next layout never has to shift the opposite edge.
  const range = start.moveRange;
  const minRight = range && x < gutter ? Math.max(x + minWidth, range.left + width) : x + minWidth;
  const maxLeft = range && x + width > right ? Math.min(x + width - minWidth, range.right) : x + width - minWidth;
  const maxTop = range && y + height > bottom ? Math.min(y + height - minHeight, range.bottom) : y + height - minHeight;
  const left = grip.includes("w") ? clamp(x + dx, leftLimit, maxLeft) : x;
  const top = grip.includes("n") ? clamp(y + dy, Math.max(gutter, y + height - start.maxHeight), maxTop) : y;
  const end = grip.includes("e") ? clamp(x + width + dx, minRight, rightLimit) : x + width;
  const base = grip.includes("s") ? clamp(y + height + dy, y + minHeight, Math.max(bottom, y + height)) : y + height;
  return changed(bounds, { x: left, y: top, width: end - left, height: base - top });
}

// Keep the configured minimum even if two tiles would overlap.
export function applicationLayout(canvas: Size, placement: Bounds | null, size: WindowSize, tile?: "fill" | Tile): Layout {
  const right = canvas.width - gutter;
  const bottom = canvas.height - gutter;
  const maxWidth = right - gutter;
  const maxHeight = bottom - gutter;
  const minWidth = Math.min(size.minWidth, maxWidth);
  const minHeight = Math.min(size.minHeight, maxHeight);
  const halfWidth = tile === "left" || tile === "right";
  const halfHeight = tile === "top" || tile === "bottom";
  const width = clamp(tile ? (halfWidth ? Math.floor(maxWidth / 2) : maxWidth) : placement?.width ?? size.width, minWidth, maxWidth);
  const height = clamp(tile ? (halfHeight ? Math.floor(maxHeight / 2) : maxHeight) : placement?.height ?? size.height, minHeight, maxHeight);
  const x = tile ? (tile === "right" ? right - width : gutter) : placement?.x ?? Math.round((canvas.width - width) / 2);
  const y = tile ? (tile === "bottom" ? bottom - height : gutter) : placement?.y ?? Math.round((canvas.height - height) / 2);
  const split = Math.min(width, size.sidebarWidth);
  // A filled window can move without shrinking. Leave enough of the title
  // bar and the layout menu accessible to recover it on the virtual desktop.
  const visibleWidth = maxWidth < size.minWidth ? width : Math.min(width, 252);
  const visibleHeight = maxHeight < size.minHeight ? height : Math.min(height, 212);
  const moveRange = { left: gutter + visibleWidth - width, right: right - visibleWidth, bottom: bottom - visibleHeight };
  return {
    bounds: { x: clamp(x, moveRange.left, moveRange.right), y: clamp(y, gutter, moveRange.bottom), width, height },
    moveRange,
    minWidth, minHeight, maxHeight, right, bottom,
    sidebarWidth: split, minSidebar: split, maxSidebar: split, defaultSidebar: split,
  };
}
