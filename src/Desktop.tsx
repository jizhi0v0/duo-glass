"use client";

import { useCallback, useId, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Window, WindowControls, type WindowControlAction, type ControlLabels } from "./Window.js";
import { LayoutControls } from "./LayoutControls.js";
import { useBrowserLayoutEffect, useWindowMotion } from "./useWindowMotion.js";
import { adjust, edges, type Adjustment, type Bounds, type Grip, type Layout, type Tile } from "./geometry.js";
export { useWindowStack, type WindowVisibility } from "./useWindowStack.js";
export { applicationLayout, type Adjustment, type Bounds, type Size, type WindowSize, type Tile, type Layout } from "./geometry.js";

type Grab = { title: string; id: number; grip: Grip; x: number; y: number; start: Layout; splitOffset: number };
export type WindowDrag = { grab: Grab; draft: Adjustment | null };

// Labels and icons inside a search field must receive the same clicks
// as the input, including the second press of a double-click.
const toolbarControls = ".dg-toolbar-group, .dg-search, .dg-arrange, button, input, select, a, textarea, [contenteditable]";

export type LayoutLabels = ControlLabels & Partial<Record<Tile | "layout" | "move" | "arrange" | "fill" | "multiple", string>>;
export type DesktopAction = WindowControlAction | "focus" | Tile;
export type SurfaceState = {
  title: string;
  front: boolean;
  layout: Layout;
  placement: Bounds | null;
  slot: Bounds;
  sidebar: boolean;
  compact?: boolean;
  fullscreen: boolean;
  zoomed: boolean;
  tile?: Tile;
  hidden?: "closed" | "minimized";
  grab: Grab | null;
  act: (action: DesktopAction) => void;
  commit: (next: Adjustment) => void;
};

/** A controlled frame. The parent owns placement, z-order and dismissal. */
export function WindowSurface({ item, appearance, active, covered = false, setDrag, label, describedBy, className,
  behavior, labels, style, children, focusAfterDismiss }: {
  item: SurfaceState;
  appearance?: "light" | "dark";
  active: boolean;
  covered?: boolean;
  setDrag: (drag: WindowDrag | null) => void;
  label: string;
  describedBy?: string;
  className?: string;
  labels?: LayoutLabels;
  behavior: "tile" | "vertical" | "fullscreen";
  style?: CSSProperties;
  children: ReactNode;
  focusAfterDismiss: (stage: HTMLElement) => HTMLElement | null;
}) {
  const { title, front, layout, sidebar, grab, act, commit, fullscreen, zoomed, hidden } = item;
  const application = behavior === "tile";
  const settings = behavior === "vertical";
  const { x, y, width, height } = layout.bounds;
  const frame = useRef<HTMLDivElement>(null);
  const foldMask = useId();
  // React 18 drops boolean inert attributes. Apply the DOM property
  // before motion transfers focus on both dismissal and restoration.
  useBrowserLayoutEffect(() => {
    frame.current!.inert = !!hidden || covered;
  }, [hidden, covered]);
  const departing = useWindowMotion(frame, item, active, covered, focusAfterDismiss);
  const showFullscreen = fullscreen || departing?.fullscreen;
  const cancel = useCallback(() => {
    if (!grab) return;
    if (frame.current?.hasPointerCapture(grab.id)) frame.current.releasePointerCapture(grab.id);
    setDrag(null);
  }, [grab, setDrag]);

  // Pointer deltas are only valid in the canvas where the grab began.
  useBrowserLayoutEffect(() => {
    if (!grab) return;
    if (layout.right !== grab.start.right || layout.bottom !== grab.start.bottom) {
      cancel();
      return;
    }
    window.addEventListener("blur", cancel);
    window.addEventListener("scroll", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("scroll", cancel);
    };
  }, [grab, layout.right, layout.bottom, cancel]);

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (grab || frame.current?.hasAttribute("data-folding") || !event.isPrimary || event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest(".dg-lights")) return;
    act("focus");
    if (target.closest(toolbarControls)) return;
    const handle = target.closest<HTMLElement>("[data-grip]");
    const grip = handle?.dataset.grip as Grip | undefined;
    if (fullscreen && grip !== "divider") return;
    if (!grip && !target.closest(".dg-toolbar")) return;
    // When the whole frame is growing, its edges are still moving. Let
    // that one transition settle before accepting a new grab.
    if (event.currentTarget.getAnimations().length) return;
    let splitOffset = 0;
    let draft: Adjustment | null = null;
    if (grip === "divider" && handle?.parentElement?.getAnimations().length) {
      // Keep the grab point distinct from the saved width during a reveal.
      const rect = handle.getBoundingClientRect();
      const visible = Math.round(rect.left + rect.width / 2 - event.currentTarget.getBoundingClientRect().left);
      if (visible < layout.minSidebar) return;
      splitOffset = visible - layout.sidebarWidth;
      draft = { sidebarWidth: visible };
    }
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      grab: { title, id: event.pointerId, grip: grip ?? "move", x: event.clientX, y: event.clientY, start: layout, splitOffset },
      draft,
    });
  }

  function track(event: PointerEvent<HTMLDivElement>, finish: boolean) {
    if (!grab || event.pointerId !== grab.id) return;
    // A move over a child can bubble immediately after lostpointercapture,
    // before React has rendered the cancellation. Don't restart the drag.
    if (!event.currentTarget.hasPointerCapture(grab.id)) return;
    const dx = Math.round(event.clientX - grab.x);
    const dy = Math.round(event.clientY - grab.y);
    const next = adjust(grab.start, grab.grip, dx + grab.splitOffset, dy);
    if (!finish) return setDrag({ grab, draft: next });
    setDrag(null);
    // A click or vertical movement alone must not resize the sidebar.
    if (next && (grab.grip !== "divider" || dx !== 0)) commit(next);
  }

  function interrupt(event: PointerEvent<HTMLDivElement>) {
    if (grab?.id === event.pointerId) cancel();
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && grab) {
      event.stopPropagation();
      cancel();
    }
    if (event.target !== event.currentTarget || grab || event.altKey || event.ctrlKey || event.metaKey) return;
    const dx = event.key === "ArrowRight" ? 10 : event.key === "ArrowLeft" ? -10 : 0;
    const dy = event.key === "ArrowDown" ? 10 : event.key === "ArrowUp" ? -10 : 0;
    if (!dx && !dy && event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (event.currentTarget.hasAttribute("data-folding")) return;
    act("focus");
    if (fullscreen || (!dx && !dy)) return;
    const resize = settings ? "s" : "se";
    const next = adjust(layout, event.shiftKey ? resize : "move", dx, dy);
    if (next) commit(next);
  }

  return (
    <div ref={frame} className={`dg-surface ${className ?? ""}`}
      role="group" aria-label={label} aria-describedby={describedBy}
      data-covered={covered || undefined} data-hidden={hidden} data-fullscreen={showFullscreen || undefined}
      tabIndex={0} data-front={front} style={{ left: x, top: y, width, height }} data-drag={grab?.grip}
      onDoubleClick={event => {
        // Pointer capture retargets clicks to the frame, including the second click.
        if (!application || grab) return;
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        if (hit?.closest(toolbarControls)) return;
        if (hit?.closest('.dg-toolbar, [data-grip="move"]')) act("zoom");
      }}
      onKeyDown={keyboard} onBlur={cancel}
      onPointerDown={begin} onPointerMove={event => track(event, false)} onPointerUp={event => track(event, true)}
      onPointerCancel={interrupt} onLostPointerCapture={interrupt}>
      <Window active={active || !!departing?.active} appearance={appearance} data-sidebar={sidebar}
        lights={application ? <LayoutControls item={item} labels={labels} /> :
          <WindowControls title={title} labels={labels} front={front} fullscreen={!!showFullscreen} zoomed={zoomed} zoomOnly={settings}
            onAction={(action, input) => {
              if (action === "fullscreen" && input === "pointer") frame.current?.focus({ preventScroll: true });
              act(action);
            }} />}
        data-compact={item.compact || undefined}
        style={{ ...style, "--dg-sidebar-width": layout.sidebarWidth + "px", "--fold-mask": `url("#${foldMask}")` } as CSSProperties}>
        <span className="dg-surface-shadow" aria-hidden="true" />
        <svg className="dg-fold-mask" aria-hidden="true" width="0" height="0">
          <mask id={foldMask}><rect fill="white" /></mask>
        </svg>
        {children}
      </Window>
      {!fullscreen && (settings ? ["n", "s"] : edges).map(edge => <span key={edge} className="dg-edge" data-grip={edge} />)}
    </div>
  );
}
