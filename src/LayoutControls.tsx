import { WindowControls } from "./Window.js";
import { useEffect, useRef, useState } from "react";
import type { SurfaceState, DesktopAction as Action, LayoutLabels } from "./Desktop.js";

export function LayoutControls({ item, labels }: { item: SurfaceState; labels?: LayoutLabels }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  function dismiss() {
    clearTimeout(timer.current);
    setOpen(false);
  }
  function show(button: HTMLButtonElement) {
    trigger.current = button;
    clearTimeout(timer.current);
    setOpen(true);
    requestAnimationFrame(() => panel.current?.querySelector("button")?.focus({ preventScroll: true }));
  }
  function choose(action: Action) {
    dismiss();
    if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
    item.act(action);
  }

  useEffect(() => {
    function outside(e: Event) {
      if (!panel.current?.contains(e.target as Node)) dismiss();
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.isComposing) return;
      if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      dismiss();
    }
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("focusin", outside);
    window.addEventListener("blur", dismiss);
    window.addEventListener("keydown", escape);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("focusin", outside);
      window.removeEventListener("blur", dismiss);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  return <>
    <WindowControls title={item.title} labels={labels} front={item.front} zoomOnly zoomed={item.zoomed} onAction={choose}
      greenButton={{
        "aria-expanded": open, "aria-haspopup": "dialog",
        onPointerEnter: e => {
          if (e.pointerType !== "mouse" || e.buttons) return;
          trigger.current = e.currentTarget;
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setOpen(true), 500);
        },
        onPointerLeave: () => {
          clearTimeout(timer.current);
          if (!panel.current?.contains(document.activeElement)) timer.current = window.setTimeout(dismiss, 200);
        },
        onContextMenu: e => {
          e.preventDefault();
          show(e.currentTarget);
        },
        onKeyDown: e => {
          if (e.key !== "ArrowDown" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          show(e.currentTarget);
        },
      }} />
    {open && <div className="dg-arrange" role="dialog" aria-label={labels?.layout ?? "Window layout"} ref={panel}
      onPointerDown={event => event.preventDefault()}
      onPointerEnter={() => clearTimeout(timer.current)}
      onPointerLeave={() => { if (!panel.current?.contains(document.activeElement)) dismiss(); }}>
      {labels?.move ?? "Move & Resize"}
      <div>{(["left", "right", "top", "bottom"] as const).map(side =>
        <button key={side} type="button" aria-label={labels?.[side] ?? `Tile ${side}`} onClick={() => choose(side)}>
          <i data-side={side} />
        </button>)}</div>
      {labels?.arrange ?? "Fill & Arrange"}
      <div>
        <button type="button" aria-label={item.zoomed ? labels?.restore ?? "Restore size" : labels?.fill ?? "Fill"} onClick={() => choose("zoom")}><i /></button>
        {["pair", "three", "four"].map(layout =>
          <button key={layout} type="button" disabled aria-label={labels?.multiple ?? "Requires more windows"}><i data-side={layout} /></button>)}
      </div>
    </div>}
  </>;
}
