import type { WindowControlAction } from "@duoupdater/glass/window";
import type { Bounds, Layout, Size, WindowTitle } from "./windowLayout";

type Hidden = { kind: "minimized" | "closed"; left: boolean };
export type Reveal = { width: number; automatic: boolean };
export type Tile = "left" | "right" | "top" | "bottom";
export type Action = "focus" | WindowControlAction | Tile;
export type WindowStatus = {
  title: WindowTitle;
  hidden?: Hidden;
  // Finder fits its contents once. Settings tracks the available height.
  zoom?: { bounds: Bounds | null; tile?: Tile; reveal?: Reveal };
};
export type Desktop<T extends WindowStatus> = {
  frames: T[];
  active: boolean;
  front: WindowTitle;
  fullscreen: boolean;
};

// Finder's rear close and minimize buttons work without raising the window.
// Only transfer focus if the window being dismissed was in front.
export function perform<T extends WindowStatus>(
  scene: Desktop<T>, title: WindowTitle, action: Action, layout: Layout,
): Desktop<T> {
  const { frames, front } = scene;
  if (action === "close" || action === "minimize") {
    const remaining = frames.find(item => item.title !== title && !item.hidden);
    // Keep a thumbnail under the pointer when the other window comes or goes.
    const left = frames.some(item => item.hidden && !item.hidden.left);
    return {
      front: remaining?.title ?? title,
      active: !!remaining && scene.active,
      fullscreen: false,
      frames: frames.map(item => item.title === title
        ? { ...item, hidden: { kind: action === "close" ? "closed" : "minimized", left } }
        : item),
    };
  }
  const full = scene.fullscreen && front === title && action !== "exit";
  return {
    front: title, active: true,
    fullscreen: action === "fullscreen" || full,
    frames: frames.map(item => {
      if (item.title !== title) return item;
      if (action === "left" || action === "right" || action === "top" || action === "bottom") {
        return { ...item, zoom: { bounds: null, tile: action } };
      }
      if (action === "zoom") {
        if (title === "Components") {
          return { ...item, zoom: item.zoom && !item.zoom.tile ? undefined : { bounds: null } };
        }
        // Moving a tall Settings window commits that height. Green can no
        // longer restore its earlier size until another resize makes room.
        if (title === "Settings" && !item.zoom && layout.bounds.height === layout.maxHeight) return item;
        const fit = title === "Settings" ? null : { ...layout.bounds, width: layout.minWidth, height: layout.minHeight };
        return { ...item, zoom: item.zoom ? undefined : { bounds: fit } };
      }
      return item.hidden ? { ...item, hidden: undefined } : item;
    }),
  };
}

// A minimized window lands on the preview's own shelf.
export function shelfSlot(canvas: Size, left: boolean): Bounds {
  const width = Math.min(128, Math.floor((canvas.width - 32) / 2));
  return {
    x: canvas.width - 12 - width - (left ? width + 8 : 0),
    y: canvas.height - 50, width, height: 38,
  };
}
