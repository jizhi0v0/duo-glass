"use client";

import { createPortal } from "react-dom";
import { observeViewport, visibleArea } from "./overlaySpace.js";
import { useFormPopup, usePopoverSupport } from "./formPopup.js";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export { ActionMenu, type MenuItem } from "./ActionMenu.js";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

type SheetProps = {
  open: boolean;
  title: string;
  onCancel: () => void;
  onAfterClose?: () => void;
  children: ReactNode;
  width?: number;
  height?: number;
  className?: string;
  alert?: boolean;
};

/** Keep the native dialog modal through the exit transition. The surrounding
 * desktop may be smaller than the requested sheet, or only partly on screen. */
export function Sheet({ open, title, onCancel, onAfterClose, children, width = 480, height, className, alert }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const handlers = useRef({ onCancel, onAfterClose });
  useLayout(() => { handlers.current = { onCancel, onAfterClose }; });
  const [present, setPresent] = useState(open);
  const id = useId();
  useLayout(() => {
    const node = ref.current!;
    (node.firstElementChild as HTMLElement).inert = !open;
    if (!open) {
      if (!node.open) return;
      let cancelled = false;
      const finish = () => {
        if (cancelled) return;
        node.close();
        setPresent(false);
        handlers.current.onAfterClose?.();
      };
      const exit = node.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === "opacity");
      if (!exit) finish();
      else exit.finished.then(finish, finish);
      return () => { cancelled = true; };
    }
    setPresent(true);
    const owner = node.closest(".dg-surface");
    const stage = node.closest("[data-dg-desktop]");
    function place() {
      // CSS can switch a live demo to a static image. A hidden modal
      // otherwise keeps even the surrounding web page inert.
      if (stage && !stage.getClientRects().length) {
        if (node.open) {
          node.close();
          setPresent(false);
          handlers.current.onCancel();
        }
        return;
      }
      const { left, top, right, bottom, dx, dy } = visibleArea(stage, true, 8);
      const parent = owner?.getBoundingClientRect() ?? stage?.getBoundingClientRect();
      const x = parent ? parent.left + dx + parent.width / 2 : (left + right) / 2;
      const y = parent ? parent.top + dy + parent.height / 2 : (top + bottom) / 2;
      node.style.maxWidth = Math.max(0, right - left) + "px";
      node.style.maxHeight = Math.max(0, bottom - top) + "px";
      const w = node.offsetWidth, h = node.offsetHeight;
      node.style.left = Math.round(Math.max(left, Math.min(right - w, x - w / 2))) + "px";
      node.style.top = Math.round(Math.max(top, Math.min(bottom - h, y - h / 2))) + "px";
    }
    if (!node.open) {
      node.showModal();
      node.scrollTop = 0;
      const first = node.querySelector<HTMLElement>("[data-initial-focus]:not(:disabled)");
      first?.focus({ preventScroll: true });
    }
    place();
    const stopViewport = observeViewport(place);
    const observer = new ResizeObserver(place);
    observer.observe(node);
    if (stage) observer.observe(stage);
    window.addEventListener("resize", place);
    document.addEventListener("scroll", place, true);
    return () => {
      stopViewport();
      observer.disconnect();
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
  }, [open]);
  return <dialog ref={ref} role={alert ? "alertdialog" : "dialog"} aria-labelledby={id}
    className={["dg-sheet", alert && "dg-alert", className].filter(Boolean).join(" ")}
    style={{ width, height }} data-closing={!open || undefined}
    onCancel={event => { event.preventDefault(); if (open) onCancel(); }}
    onKeyDown={event => {
      if (event.key !== "Escape" || event.nativeEvent.isComposing || event.defaultPrevented) return;
      event.stopPropagation();
      event.preventDefault();
      if (open && !event.repeat) onCancel();
    }}>
    <div className="dg-sheet-body">
      <h2 id={id}>{title}</h2>
      {(open || present) && children}
    </div>
  </dialog>;
}

export function Alert({ message, children, ...props }: Omit<SheetProps, "width" | "height" | "alert"> & {
  message: ReactNode;
}) {
  return <Sheet {...props} width={310} alert>
    <div className="dg-alert-message">{message}</div>
    <div className="dg-alert-actions">{children}</div>
  </Sheet>;
}

/** Interactive content with an anchored pointer. Unlike a sheet it leaves
 * the underlying document available and dismisses on an outside press. */
export function Popover({ label, trigger: icon, children, className, width = 340 }: {
  label: string;
  trigger: ReactNode;
  className?: string;
  width?: number;
  children: ReactNode;
}) {
  const enhanced = usePopoverSupport();
  const [open, show] = useState(false);
  const id = useId();
  const dismiss = useCallback(() => show(false), []);
  const focus = useCallback((popup: HTMLElement) => popup.focus({ preventScroll: true }), []);
  const { trigger, surface, beginPress, activateTrigger } =
    useFormPopup<HTMLDivElement>(open, dismiss, { afterShow: focus });
  const bubble = <div className="dg-form-popup dg-tooltip dg-popover" id={id} role="dialog"
    ref={surface} aria-label={label} style={{ width }} tabIndex={-1}
    popover={enhanced ? "manual" : undefined} hidden={!enhanced && !open} aria-hidden={!open}>
    <div>{children}</div>
    <svg aria-hidden="true"><path /></svg>
  </div>;
  return <>
    <button {...trigger} type="button" className={className} aria-label={label}
      aria-haspopup="dialog" aria-controls={id} aria-expanded={open}
      onPointerDown={event => { beginPress(event); }}
      onClick={event => { if (activateTrigger(event)) show(!open); }}>
      {icon}
    </button>
    {!enhanced && open ? createPortal(bubble, trigger.ref.current?.closest(
      CSS.supports("selector(:modal)") ? "dialog:modal" : "dialog[open]"
    ) ?? document.body) : bubble}
  </>;
}
