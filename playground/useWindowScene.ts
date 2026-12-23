import { useLayoutEffect, useState } from "react";
import type { Values } from "./Preview";
import type { Drag } from "./WindowPreview";
import { perform, shelfSlot, type Action, type Desktop, type Reveal, type WindowStatus } from "./windowActions";
import { restoreSidebar, settingsLayout, applicationLayout, windowLayout, type Adjustment, type Bounds, type WindowTitle } from "./windowLayout";

type Mode = "light" | "dark";
type Frame = WindowStatus & {
  sidebar: boolean;
  placement: Bounds | null;
  reveal: Reveal | null;
  edits: Partial<Record<Mode, Values>>;
  query?: string;
  compactSidebar?: boolean;
  example?: { id: string };
  sampleEdited?: boolean;
};
type Scene = Desktop<Frame>;

function initial(title: WindowTitle): Frame {
  return { title, sidebar: true, placement: null, reveal: null, edits: {} };
}

function desktop(front: WindowTitle, ...behind: WindowTitle[]): Scene {
  return { active: true, fullscreen: false, front, frames: [...behind, front].map(initial) };
}

export function useWindowScene(view: "frame" | "stack" | "settings" | "components" | null, mode: Mode) {
  const single = useState(() => desktop("Documents"));
  const pair = useState(() => desktop("Archive", "Documents"));
  const settings = useState(() => desktop("Settings"));
  const examples = useState(() => desktop("Components"));
  const [scene, setScene] = view === "components" ? examples : view === "stack" ? pair : view === "settings" ? settings : single;
  const [revision, setRevision] = useState(0);
  const [canvas, setCanvas] = useState({ width: 1120, height: 660 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const key = view + "-" + revision;

  useLayoutEffect(() => {
    if (!view) return;
    const element = document.querySelector<HTMLElement>(".finder-stage")!;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (width && height) setCanvas({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      setDrag(null);
    };
  }, [view, key]);

  // Keep the DOM order fixed. Raising a window must not interrupt its
  // pointer capture or move the sidebar into a different backdrop.
  const frames = scene.frames.map(state => {
    const { title, sidebar, placement, reveal, edits, zoom, hidden } = state;
    const front = title === scene.front;
    const fullscreen = front && scene.fullscreen;
    const slot = shelfSlot(canvas, !!hidden?.left);
    const held = drag?.grab.title === title ? drag : null;
    const adjustment = held?.draft;
    const split = adjustment && "sidebarWidth" in adjustment ? adjustment.sidebarWidth : undefined;
    const values = edits[mode];
    const preferred = values?.["sidebar-width"];
    const reference = view === "stack" && (title === "Documents" || title === "Archive") ? title : undefined;
    // Recompute room for the returning sidebar on the current canvas. Never
    // commit the temporary dimensions imposed by a smaller viewport.
    const position = zoom?.bounds ?? placement;
    const room = zoom ? zoom.reveal : reveal;
    const expanded = room && restoreSidebar(windowLayout(canvas, position, false, room.width, reference), room.automatic);
    const draft = adjustment && "bounds" in adjustment ? adjustment.bounds : null;
    const application = title === "Components";
    const layout = application
      ? applicationLayout(canvas, draft ?? position, { width: 680, height: 492, minWidth: 540, minHeight: 340, sidebarWidth: 192 }, !draft && zoom ? zoom.tile ?? "fill" : undefined)
      : title === "Settings"
      ? settingsLayout(canvas, draft ?? position, !!zoom && !draft)
      : windowLayout(canvas, draft ?? expanded ?? position, sidebar, split || preferred, reference, fullscreen);

    const compact = application && layout.bounds.width < 560;

    function act(action: Action) {
      if (action === "focus" && front && scene.active) return;
      setScene(current => perform(current, title, action, layout));
    }

    function update(patch: Partial<Omit<Frame, "title">>) {
      setScene(current => ({
        ...current, frames: current.frames.map(frame => frame.title === title ? { ...frame, ...patch } : frame),
      }));
    }
    function change(name: keyof Values, value: number) {
      update({ edits: { ...edits, [mode]: { ...values, [name]: value } } });
    }
    function commit(next: Adjustment) {
      if ("bounds" in next) update({ placement: next.bounds, zoom: undefined, reveal: null });
      else if (next.sidebarWidth) change("sidebar-width", next.sidebarWidth);
      else update({ sidebar: false });
    }
    function showSidebar(show: boolean) {
      if (compact) return update({ compactSidebar: show });
      // A reveal can grow the frame, but a narrower split must not shrink it.
      if (application || !show || (!position && layout.sidebarWidth <= layout.maxSidebar)) return update({ sidebar: show });
      // Reserve room separately. A new fit must not inherit a wider split
      // from the regular frame or save temporary viewport constraints.
      const reserve = (previous?: Reveal | null): Reveal => ({
        width: Math.max(previous?.width ?? 0, preferred ?? 0),
        automatic: preferred === undefined || !!previous?.automatic,
      });
      update({ sidebar: true, reveal: reserve(reveal), zoom: zoom && { ...zoom, reveal: reserve(zoom.reveal) } });
    }
    return {
      title, front, hidden: hidden?.kind, fullscreen, zoomed: !!zoom && !zoom.tile, tile: zoom?.tile, placement, slot, layout, values,
      grab: held?.grab ?? null, compact, sidebar: compact ? !!state.compactSidebar : sidebar && split !== 0, act, commit, change, showSidebar,
      example: state.example, selectExample: (id: string) => update({ example: { id } }),
      markSampleEdited: () => { if (!state.example && !state.sampleEdited) update({ sampleEdited: true }); },
      search: application || title === "Settings" ? { query: state.query ?? "", change: (query: string) => update({ query }) } : null,
      dirty: !!(values || placement || expanded || !sidebar || hidden || fullscreen || zoom || state.query || state.compactSidebar || state.example || state.sampleEdited),
    };
  });

  const defaultFront = scene.frames.at(-1)!.title;
  function reset() {
    setScene({
      active: true, fullscreen: false, front: defaultFront,
      frames: scene.frames.map(({ title, edits }) => ({ ...initial(title), edits: { ...edits, [mode]: undefined } })),
    });
    // Mount fresh frames without replaying a sidebar reveal.
    setRevision(value => value + 1);
  }
  return {
    key, frames, front: frames.find(frame => frame.front)!, active: scene.active,
    setActive: (active: boolean) => setScene(current => ({ ...current, active })),
    dragging: !!drag, setDrag, reset,
    dirty: !scene.active || scene.front !== defaultFront || frames.some(frame => frame.dirty),
  };
}

export type PreviewFrame = ReturnType<typeof useWindowScene>["frames"][number];
