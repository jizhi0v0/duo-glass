import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/window.css";
import { useCallback, useId, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { variables } from "./Preview";
import { WindowLights } from "./WindowLights";
import { useWindowMotion } from "./useWindowMotion";
import type { PreviewFrame } from "./useWindowScene";
import { adjust, edges, type Adjustment, type Grip, type Layout, type WindowTitle } from "./windowLayout";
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
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="8.55" cy="8.25" r="5.9" />
      <path d="m12.9 12.6 4.25 4.25" strokeWidth="2" />
    </svg>
  );
}

function History() {
  return (
    <Window.Group className="window-history">
      <span><svg viewBox="0 0 20 20"><path d="m13 3.75-6.4 6.1L13 16.3" /></svg></span>
      <span><svg viewBox="0 0 20 20"><path d="m7 3.75 6.4 6.1L7 16.3" /></svg></span>
    </Window.Group>
  );
}

// The shell has no settings data. Keep the search text local to the scene.
function SettingsSearch({ query, change }: NonNullable<PreviewFrame["search"]>) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="dg-field settings-search">
      <label>
        <Magnifier />
        <input type="search" aria-label="Search settings" placeholder="Search" ref={input}
          value={query} onChange={event => change(event.target.value)} autoComplete="off" spellCheck={false}
          onKeyDown={event => {
            if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (query) change("");
            else event.currentTarget.blur();
          }} />
      </label>
      {query && (
        <button type="button" aria-label="Clear search" onClick={() => {
          change("");
          input.current!.focus({ preventScroll: true });
        }}>
          <svg aria-hidden="true" viewBox="0 0 14 14">
            <path d="M4.5 4.5l5 5m0-5-5 5" />
          </svg>
        </button>
      )}
    </div>
  );
}

// Keep Finder-specific icons out of the reusable frame. The toolbar is a
// visual sample, with no file selection or filesystem actions behind it.
function FinderToolbar({ title }: { title: string }) {
  return (
    <Window.Toolbar className="finder-toolbar" aria-hidden="true">
      <History />
      <span className="finder-title">{title}</span>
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

type Grab = { title: WindowTitle; id: number; grip: Grip; x: number; y: number; start: Layout; splitOffset: number };
export type Drag = { grab: Grab; draft: Adjustment | null };

export function WindowPreview({ item, mode, active, covered, setDrag }: {
  item: PreviewFrame;
  mode: "light" | "dark";
  active: boolean;
  covered: boolean;
  setDrag: (drag: Drag | null) => void;
}) {
  const { title, values, front, layout, sidebar, grab, act, commit, fullscreen, zoomed, hidden } = item;
  const settings = title === "Settings";
  const { x, y, width, height } = layout.bounds;
  const frame = useRef<HTMLDivElement>(null);
  const foldMask = useId();
  const departing = useWindowMotion(frame, item, active, covered);
  const showFullscreen = fullscreen || departing?.fullscreen;
  const cancel = useCallback(() => {
    if (!grab) return;
    if (frame.current?.hasPointerCapture(grab.id)) frame.current.releasePointerCapture(grab.id);
    setDrag(null);
  }, [grab, setDrag]);

  // Pointer deltas are only valid in the canvas where the grab began.
  useLayoutEffect(() => {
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
    if (target.closest(".dg-toolbar-group")) return;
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
    <div ref={frame} className="finder-window" role="group" aria-label={settings ? "System Settings window" : title + " window"} aria-describedby="window-help"
      inert={!!hidden || covered} data-hidden={hidden} data-fullscreen={showFullscreen || undefined}
      tabIndex={0} data-front={front} style={{ left: x, top: y, width, height }} data-drag={grab?.grip}
      onKeyDown={keyboard} onBlur={cancel}
      onPointerDown={begin} onPointerMove={event => track(event, false)} onPointerUp={event => track(event, true)}
      onPointerCancel={interrupt} onLostPointerCapture={interrupt}>
      <Window active={active || !!departing?.active} appearance={mode} data-sidebar={sidebar}
        lights={<WindowLights title={title} front={front} fullscreen={!!showFullscreen} zoomed={zoomed} act={act} />}
        style={variables({ ...values, "sidebar-width": layout.sidebarWidth })}>
        <span className="finder-shadow" aria-hidden="true" />
        <svg className="finder-fold-mask" aria-hidden="true" width="0" height="0">
          <mask id={foldMask}><rect fill="white" /></mask>
        </svg>
        <Window.Sidebar aria-hidden={!sidebar} onFocus={() => act("focus")}
          style={{ "--fold-mask": `url("#${foldMask}")` } as CSSProperties}>
          <span data-grip="move" />
          {item.search && <SettingsSearch {...item.search} />}
        </Window.Sidebar>
        <Window.Main>
          {settings ? <Window.Toolbar aria-hidden="true"><History /></Window.Toolbar> : <FinderToolbar title={title} />}
          <Window.Content />
        </Window.Main>
        {!settings && <span data-grip="divider" />}
      </Window>
      {!fullscreen && (settings ? ["n", "s"] : edges).map(edge => <span key={edge} className="finder-edge" data-grip={edge} />)}
    </div>
  );
}
