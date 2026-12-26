"use client";

import {
  useCallback, useId, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type MouseEvent, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { clientOffset, observeDialog, observeViewport, popupSpace } from "./overlaySpace.js";
import { revealOption, usePopoverSupport } from "./formPopup.js";

export type MenuItem = {
  label: string;
  disabled?: boolean;
  checked?: boolean;
  dividerBefore?: boolean;
} & ({ action: () => void; items?: never } | { items: readonly MenuItem[]; action?: never });

type Trigger = {
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls"?: string;
  onContextMenu: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
};
type Anchor = { element: HTMLElement; point?: { x: number; y: number }; keyboard: boolean };

/** Spread trigger props on an existing focusable element. Context-only
 * triggers keep their primary click, for example a selectable list row. */
export function ActionMenu({ items, label, contextOnly, children }: {
  label: string;
  items: readonly MenuItem[];
  contextOnly?: boolean;
  children: (trigger: Trigger) => ReactNode;
}) {
  const id = useId();
  const [anchor, setAnchor] = useState<Anchor>();
  const close = useCallback((restore = true) => {
    if (restore) anchor?.element.focus({ preventScroll: true });
    setAnchor(undefined);
  }, [anchor]);
  function show(element: HTMLElement, keyboard: boolean, point?: Anchor["point"]) {
    if (!items.length || element.closest("[inert], :disabled, [aria-disabled=true]")) return;
    setAnchor({ element, keyboard, point });
  }
  return <>
    {children({
      "aria-haspopup": "menu",
      "aria-expanded": !!anchor,
      "aria-controls": anchor ? id : undefined,
      onContextMenu(event) {
        if (event.defaultPrevented) return;
        event.preventDefault();
        const { clientX: x, clientY: y } = event;
        if (!x && !y) return show(event.currentTarget, true);
        // A context menu belongs at the original click, even if its
        // trigger moves during a sheet transition or a viewport pan.
        const { dx, dy } = clientOffset();
        show(event.currentTarget, false, { x: x + dx, y: y + dy });
      },
      onKeyDown(event) {
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.target !== event.currentTarget) return;
        if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey) ||
            (!contextOnly && event.key === "ArrowDown")) {
          event.preventDefault();
          show(event.currentTarget, true);
        }
      },
      ...(!contextOnly && { onClick(event: MouseEvent<HTMLElement>) {
        if (!event.ctrlKey && !event.defaultPrevented) {
          if (anchor) close();
          else show(event.currentTarget, !event.detail);
        }
      } }),
    })}
    {anchor && <MenuLevel {...{ id, items, label, anchor, close }} root={anchor.element} />}
  </>;
}

function position(menu: HTMLElement, anchor: Anchor, nested: boolean, stage: Element | null) {
  const space = popupSpace(menu, stage, 5);
  const { left, top, right, bottom } = space;
  const rect = anchor.element.getBoundingClientRect();
  const frame = {
    left: space.x(rect.left), top: space.y(rect.top), right: space.x(rect.right), bottom: space.y(rect.bottom),
  };
  menu.style.setProperty("--dg-menu-width", Math.max(0, right - left) + "px");
  const list = menu.firstElementChild as HTMLElement;
  list.style.maxHeight = Math.max(0, bottom - top - 10) + "px";
  const selected = list.querySelector<HTMLElement>("[data-active]");
  if (selected) revealOption(selected);
  const w = menu.offsetWidth, h = menu.offsetHeight;
  let x = anchor.point ? space.x(anchor.point.x - space.dx) : frame.left;
  let y = anchor.point ? space.y(anchor.point.y - space.dy) : frame.bottom + 3;
  if (nested) {
    x = frame.right + 3;
    if (x + w > right && frame.left - left > right - frame.right) x = frame.left - w - 3;
    y = frame.top - 5;
  } else if (!anchor.point && y + h > bottom && frame.top - h - 3 >= top) {
    y = frame.top - h - 3;
  }
  menu.style.left = Math.max(left, Math.min(right - w, x)) + "px";
  menu.style.top = Math.max(top, Math.min(bottom - h, y)) + "px";
  return list.scrollTop;
}

function MenuLevel({ id, items, label, anchor, root, close, back }: {
  id: string;
  items: readonly MenuItem[];
  label: string;
  anchor: Anchor;
  root: HTMLElement;
  close: (restore?: boolean) => void;
  back?: () => void;
}) {
  const enhanced = usePopoverSupport();
  const ref = useRef<HTMLSpanElement>(null);
  const first = items.findIndex(item => !item.disabled);
  const [active, setActive] = useState(anchor.keyboard ? first : -1);
  const [child, setChild] = useState<{ index: number; anchor: Anchor }>();
  const placedScroll = useRef(0);
  const nested = !!back;
  const pending = useRef<{ timer: number; index: number; label: string } | undefined>(undefined);
  const search = useRef({ text: "", time: 0 });
  const clear = () => { clearTimeout(pending.current?.timer); pending.current = undefined; };
  useLayoutEffect(() => clear, []);
  useLayoutEffect(() => {
    // A host may replace the hovered row without moving the pointer.
    // Keep a refreshed submenu, but never open a new target on its timer.
    const hover = pending.current;
    if (!hover) return;
    const item = items[hover.index];
    if (!item?.items?.length || item.disabled || item.label !== hover.label) {
      clear();
      setActive(-1);
    }
  });
  useLayoutEffect(() => {
    const menu = ref.current!;
    const stage = root.closest("[data-dg-desktop]");
    if (enhanced) menu.showPopover();
    else menu.style.colorScheme = getComputedStyle(root).colorScheme;
    const place = () => { placedScroll.current = position(menu, anchor, nested, stage); };
    place();
    menu.focus({ preventScroll: true });
    const stopViewport = observeViewport(place);
    const observer = new ResizeObserver(place);
    observer.observe(menu);
    const stopObserving = observeDialog(menu, observer, place);
    if (stage) observer.observe(stage);
    const origin = root.getBoundingClientRect();
    const outside = (event: Event) => {
      if (!(event.target instanceof Node) || menu.contains(event.target)) return;
      // A sidebar can dispatch a pending scroll after keyboard focus has
      // already moved to this menu. Only its anchor's movement matters.
      if (event.type === "scroll" && !root.contains(event.target)) {
        const rect = root.getBoundingClientRect();
        if (origin.x === rect.x && origin.y === rect.y) return;
      }
      if (event.type === "pointerdown" && root.contains(event.target)) {
        // The trigger owns its click. Do not blur the open menu in between.
        if (event.target === root || (event.target instanceof Element && event.target.closest("button") === root)) {
          event.preventDefault();
          return;
        }
      }
      close(event.type === "scroll");
    };
    const dismiss = () => close();
    const events = ["pointerdown", "focusin", "scroll"];
    if (!nested) {
      for (const name of events) document.addEventListener(name, outside, true);
      window.addEventListener("blur", dismiss);
      window.addEventListener("resize", dismiss);
    }
    return () => {
      stopViewport();
      observer.disconnect();
      stopObserving?.();
      for (const name of events) document.removeEventListener(name, outside, true);
      window.removeEventListener("blur", dismiss);
      window.removeEventListener("resize", dismiss);
    };
  }, [root, anchor, nested, close, enhanced]);

  function row(index: number) {
    return ref.current!.firstElementChild!.children[index] as HTMLElement;
  }
  function select(index: number, keyboard: boolean) {
    clear();
    setActive(index);
    setChild(undefined);
    ref.current?.focus({ preventScroll: true });
    if (keyboard && index >= 0) revealOption(row(index));
  }
  function enter(index: number, keyboard: boolean) {
    const item = items[index];
    if (!item || item.disabled) return;
    clear();
    if (item.items) {
      const element = row(index);
      placedScroll.current = element.parentElement!.scrollTop;
      setActive(index);
      setChild({ index, anchor: { element, keyboard } });
    } else {
      close();
      item.action();
    }
  }
  function navigate(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    event.stopPropagation();
    const key = event.key;
    if (key === "Tab") return close();
    event.preventDefault();
    if (key === "Escape" || (nested && key === "ArrowLeft")) {
      if (!event.repeat) (back ?? close)();
      return;
    }
    if (key === "Enter" || key === " " || (key === "ArrowRight" && items[active]?.items)) {
      if (!event.repeat) enter(active, true);
      return;
    }
    const enabled = items.map((_, i) => i).filter(i => !items[i].disabled);
    if (!enabled.length) return;
    const start = enabled.indexOf(active);
    if (key === "Home" || key === "End" || key === "ArrowDown" || key === "ArrowUp") {
      const next = key === "Home" ? 0 : key === "End" ? enabled.length - 1 :
        key === "ArrowDown" ? (start + 1) % enabled.length : (start <= 0 ? enabled.length : start) - 1;
      select(enabled[next], true);
    } else if (key.length === 1) {
      const time = performance.now();
      const char = key.toLocaleLowerCase();
      const prior = time - search.current.time < 700 ? search.current.text : "";
      const text = prior === char ? char : prior + char;
      search.current = { text, time };
      const offset = Math.max(0, start + (text === char ? 1 : 0));
      const hit = [...enabled.slice(offset), ...enabled.slice(0, offset)]
        .find(i => items[i].label.toLocaleLowerCase().startsWith(text));
      if (hit !== undefined) select(hit, true);
    }
  }
  const sub = child && items[child.index];
  const menu = <span ref={ref} id={id} className="dg-form-popup dg-picker-menu dg-action-menu"
    role="menu" aria-label={label} popover={enhanced ? "manual" : undefined} tabIndex={-1}
    aria-activedescendant={items[active] ? id + "-" + active : undefined}
    onKeyDown={navigate} onMouseDown={event => event.preventDefault()}
    onContextMenu={event => event.preventDefault()}
    onPointerLeave={() => { if (!child) clear(); }}>
    <span className="dg-picker-items" tabIndex={-1} onScroll={event => {
      // A queued scroll from revealing the owner during layout must
      // not dismiss its newly positioned submenu.
      if (child && event.currentTarget.scrollTop !== placedScroll.current) select(active, false);
    }}>
      {items.map((item, i) => <span key={i} id={id + "-" + i}
        role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"} aria-checked={item.checked}
        aria-disabled={item.disabled} aria-haspopup={item.items && "menu"}
        aria-expanded={item.items && child?.index === i} aria-controls={child?.index === i ? id + "-sub" : undefined}
        data-active={active === i || undefined} data-divider={item.dividerBefore || undefined}
        onPointerMove={event => {
          if (event.pointerType !== "mouse" || active === i && (!item.items || child?.index === i || pending.current !== undefined)) return;
          select(item.disabled ? -1 : i, false);
          if (item.items?.length && !item.disabled) {
            pending.current = { index: i, label: item.label, timer: window.setTimeout(() => enter(i, false), 150) };
          }
        }}
        onClick={event => { if (!event.ctrlKey && event.button === 0) enter(i, false); }}>
        {item.checked && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 5 10l5-8" /></svg>}
        {item.label}
        {item.items && <svg className="dg-menu-next" viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2 4 4-4 4" /></svg>}
      </span>)}
    </span>
    {child && sub?.items && <MenuLevel key={child.index} id={id + "-sub"} label={sub.label}
      anchor={child.anchor} items={sub.items} root={root} close={close} back={() => select(child.index, true)} />}
  </span>;
  return enhanced || nested ? menu : createPortal(menu, root.closest(".dg-popover, dialog[open]") ?? document.body);
}
