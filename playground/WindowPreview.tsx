import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/window.css";
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { variables, type Settings } from "./Preview";
import { adjust, edges, type Adjustment, type Grip, type Layout } from "./windowLayout";
import "./window-preview.css";

function Grid() {
  return (
    <svg viewBox="0 0 20 20">
      {[3.1, 11.4].flatMap(x => [3, 11.3].map(y =>
        <rect key={x + ":" + y} x={x} y={y} width="5.85" height="5.85" rx="1.1" />
      ))}
    </svg>
  );
}

function Magnifier() {
  return (
    <svg viewBox="0 0 20 20">
      <circle cx="8.55" cy="8.25" r="5.9" />
      <path d="m12.9 12.6 4.25 4.25" strokeWidth="2" />
    </svg>
  );
}

// Keep Finder-specific icons out of the reusable frame. The toolbar is a
// visual sample, with no file selection or filesystem actions behind it.
function FinderToolbar() {
  return (
    <Window.Toolbar className="finder-toolbar" aria-hidden="true">
      <Window.Group className="finder-history">
        <span><svg viewBox="0 0 20 20"><path d="m13 3.75-6.4 6.1L13 16.3" /></svg></span>
        <span><svg viewBox="0 0 20 20"><path d="m7 3.75 6.4 6.1L7 16.3" /></svg></span>
      </Window.Group>
      <span className="finder-title">Documents</span>
      <Window.Group className="finder-views">
        <span className="chosen"><Grid /></span>
        <span>
          <svg viewBox="0 0 20 20">
            <path d="M6.7 4.9h11.4M6.7 9.9h11.4M6.7 14.9h11.4" />
            <path d="M3 4.9h.12m-.12 5h.12m-.12 5h.12" strokeWidth="2.15" />
          </svg>
        </span>
        <span>
          <svg viewBox="0 0 20 20">
            <rect x="1.65" y="3.05" width="17.8" height="13.6" rx="1.45" />
            <path d="M7.5 3.2v13.25M13.5 3.2v13.25" />
          </svg>
        </span>
        <span>
          <svg viewBox="0 0 20 20">
            <rect x="1.6" y="3.2" width="17.3" height="9" rx="1.4" />
            {[1.4, 5.25, 9.1, 12.95, 16.8].map(x => <rect key={x} x={x} y="14.5" width="2.55" height="2.55" rx=".4" fill="currentColor" stroke="none" />)}
          </svg>
        </span>
      </Window.Group>
      <Window.Group className="finder-compact">
        <span>
          <Grid />
          <svg viewBox="0 0 8 12"><path d="m1 4 3-3 3 3m-6 4 3 3 3-3" /></svg>
        </span>
      </Window.Group>
      <Window.Group className="finder-group">
        <span>
          <svg viewBox="0 0 20 20" strokeWidth="1.16">
            <path d="M1.35 1.8h16.45M1.35 11.2h16.45" strokeWidth="1.4" />
            {[1.45, 7.8, 14.15].flatMap(x => [4.7, 14.1].map(y =>
              <rect key={x + ":" + y} x={x} y={y} width="3.7" height="3.7" rx=".7" />
            ))}
          </svg>
          <svg viewBox="0 0 8 6"><path d="m1 1.95 3 2.7 3-2.7" /></svg>
        </span>
      </Window.Group>
      <Window.Group className="finder-actions">
        <span><svg viewBox="0 0 20 20"><path d="M7.2 7H5.1Q3 7 3 9.1v7.2q0 2 2 2h9.4q2 0 2-2V9.1Q16.4 7 14.3 7h-2.1M9.7 11.45V.9m-2.8 2.8L9.7.9l2.8 2.8" /></svg></span>
        <span><svg viewBox="0 0 20 20"><path d="M10 2.7q.7-.7 1.7-.7h4.4q2.1 0 2.1 2.1v4.4q0 1-.7 1.7l-7.7 7.7q-1.4 1.4-2.8 0l-5-5q-1.4-1.4 0-2.8z" /><circle cx="13.8" cy="6.4" r=".45" /></svg></span>
        <span><svg viewBox="0 0 20 20"><path d="M3.5 9.8h.1M9.5 9.8h.1M15.5 9.8h.1" strokeWidth="3.15" /></svg></span>
      </Window.Group>
      <Window.Group className="finder-more">
        <span><svg viewBox="0 0 20 20"><path d="m3 3.6 6.4 6.4L3 16.4m7.7-12.8 6.4 6.4-6.4 6.4" /></svg></span>
      </Window.Group>
      <Window.Group className="finder-search">
        <span><Magnifier /><span>Search</span></span>
      </Window.Group>
    </Window.Toolbar>
  );
}

type Drag = { id: number; grip: Grip; x: number; y: number; start: Layout; splitOffset: number };

export function WindowPreview({ settings, mode, wallpaper, active, sidebar, layout, activate, preview, commit }: {
  settings: Settings;
  mode: "light" | "dark";
  wallpaper: string;
  active: boolean;
  sidebar: boolean;
  layout: Layout;
  activate: (active: boolean) => void;
  preview: (adjustment: Adjustment | null) => void;
  commit: (adjustment: Adjustment) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const { x, y, width, height } = layout.bounds;
  const frame = useRef<HTMLDivElement>(null);
  const previous = useRef({ sidebar, x, width });
  const cancel = useCallback(() => {
    if (!drag) return;
    if (frame.current?.hasPointerCapture(drag.id)) frame.current.releasePointerCapture(drag.id);
    setDrag(null);
    preview(null);
  }, [drag, preview]);

  // Pointer deltas are only valid in the canvas where the drag began.
  useLayoutEffect(() => {
    if (!drag) return;
    if (layout.right !== drag.start.right || layout.bottom !== drag.start.bottom) {
      cancel();
      return;
    }
    window.addEventListener("blur", cancel);
    window.addEventListener("scroll", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("scroll", cancel);
    };
  }, [drag, layout.right, layout.bottom, cancel]);

  // At minimum size the outer frame grows with the returning sidebar.
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { sidebar, x, width };
    if (drag || !sidebar || from.sidebar || width <= from.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const motion = frame.current!.animate([
      { left: `${from.x}px`, width: `${from.width}px` },
      { left: `${x}px`, width: `${width}px` },
    ], { duration: 230, easing: "ease-in-out" });
    return () => motion.cancel();
  }, [sidebar, width, x, drag]);

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    activate(true);
    const target = event.target as Element;
    if (target.closest(".dg-toolbar-group, .dg-lights")) return;
    const handle = target.closest<HTMLElement>("[data-grip]");
    const grip = handle?.dataset.grip as Grip | undefined;
    if (!grip && !target.closest(".finder-toolbar")) return;
    // When the whole frame is growing, its edges are still moving. Let
    // that one transition settle before accepting a new grab.
    if (event.currentTarget.getAnimations().length) return;
    let splitOffset = 0;
    if (grip === "divider" && handle?.parentElement?.getAnimations().length) {
      // Keep the grab point distinct from the saved width during a reveal.
      const rect = handle.getBoundingClientRect();
      const visible = Math.round(rect.left + rect.width / 2 - event.currentTarget.getBoundingClientRect().left);
      if (visible < layout.minSidebar) return;
      splitOffset = visible - layout.sidebarWidth;
      preview({ sidebarWidth: visible });
    }
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id: event.pointerId, grip: grip ?? "move", x: event.clientX, y: event.clientY, start: layout, splitOffset });
  }

  function track(event: PointerEvent<HTMLDivElement>, finish: boolean) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = Math.round(event.clientX - drag.x);
    const dy = Math.round(event.clientY - drag.y);
    const next = adjust(drag.start, drag.grip, dx + drag.splitOffset, dy);
    if (!finish) return preview(next);
    setDrag(null);
    // A click or vertical movement alone must not resize the sidebar.
    if (next && (drag.grip !== "divider" || dx !== 0)) commit(next);
    else preview(null);
  }

  function interrupt(event: PointerEvent<HTMLDivElement>) {
    if (drag?.id === event.pointerId) cancel();
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") cancel();
    if (drag || event.altKey || event.ctrlKey || event.metaKey) return;
    const dx = event.key === "ArrowRight" ? 10 : event.key === "ArrowLeft" ? -10 : 0;
    const dy = event.key === "ArrowDown" ? 10 : event.key === "ArrowUp" ? -10 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    activate(true);
    const next = adjust(layout, event.shiftKey ? "se" : "move", dx, dy);
    if (next) commit(next);
  }

  return (
    <section className={`stage finder-stage ${wallpaper}`} aria-label="Window preview"
      onPointerDown={event => {
        if (!drag && event.isPrimary && event.button === 0 && event.target === event.currentTarget) activate(false);
      }}>
      <div ref={frame} className="finder-window" role="group" aria-label="Documents window" aria-describedby="window-help"
        tabIndex={0} style={{ left: x, top: y, width, height }} data-drag={drag?.grip}
        onKeyDown={keyboard} onBlur={cancel}
        onPointerDown={begin} onPointerMove={event => track(event, false)} onPointerUp={event => track(event, true)}
        onPointerCancel={interrupt} onLostPointerCapture={interrupt}>
        <Window active={active} appearance={mode} data-sidebar={sidebar}
          style={variables({ ...settings.frame, "sidebar-width": layout.sidebarWidth })}>
          <Window.Sidebar aria-hidden={!sidebar}>
            <span data-grip="move" />
          </Window.Sidebar>
          <Window.Main>
            <FinderToolbar />
            <Window.Content />
          </Window.Main>
          <span data-grip="divider" />
        </Window>
        {edges.map(edge => <span key={edge} className="finder-edge" data-grip={edge} />)}
      </div>
    </section>
  );
}
