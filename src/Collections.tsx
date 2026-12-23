"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ActionMenu, type MenuItem } from "./ActionMenu.js";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type TabItem<T extends string> = {
  id: T;
  label: string;
  icon?: ReactNode;
  count?: number;
  /** Reserve digits for the unfiltered count, so the icon stays put. */
  total?: number;
  controls?: string;
  disabled?: boolean;
};

// Shrink only labels that need it, then allow wrapping. Measure the
// untransformed text and its slot so a scale change cannot resize either.
function TabLabel({ label }: { label: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayout(() => {
    const text = ref.current!;
    const slot = text.parentElement!;
    const fit = () => {
      const scale = text.offsetWidth ? Math.min(1, slot.clientWidth / text.offsetWidth) : 1;
      text.style.transform = scale < 1 ? "scale(" + Math.max(.8, scale) + ")" : "";
    };
    const observer = new ResizeObserver(fit);
    observer.observe(text);
    observer.observe(slot);
    fit();
    return () => observer.disconnect();
  }, []);
  return <span className="dg-tab-label"><span ref={ref}>{label}</span></span>;
}

/** A single selection. Scrubbing previews a tab without opening its content. */
export function TabStrip<T extends string>({ label, items, value, onChange }: {
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<T>();
  const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null);
  const consumed = useRef(false);
  const enabled = items.filter(item => !item.disabled);
  const selected = enabled.find(item => item.id === value) ?? enabled[0];
  function choose(id: T) {
    const index = items.findIndex(item => item.id === id && !item.disabled);
    if (index < 0) return;
    (track.current!.children[index] as HTMLElement).focus({ preventScroll: true });
    if (id !== value) onChange(id);
  }
  function target(x: number) {
    const buttons = Array.from(track.current!.children);
    let index = buttons.length - 1;
    while (index > 0 && x < buttons[index].getBoundingClientRect().left) index--;
    const item = items[index];
    return item && !item.disabled ? item.id : undefined;
  }
  function move(event: PointerEvent) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    if (!active.moved && Math.abs(active.x - event.clientX) < 4) return;
    active.moved = true;
    setPreview(target(event.clientX));
  }
  function cancel() {
    drag.current = null;
    setPreview(undefined);
  }
  function abandon() {
    consumed.current = true;
    cancel();
    if (track.current?.contains(document.activeElement)) {
      track.current.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    }
  }
  function navigate(event: KeyboardEvent) {
    if (drag.current && event.key === "Escape" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      abandon();
      return;
    }
    if (drag.current || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    const index = enabled.indexOf(selected);
    const next = event.key === "Home" ? 0 : event.key === "End" ? enabled.length - 1 :
      event.key === "ArrowRight" ? (index + 1) % enabled.length :
      event.key === "ArrowLeft" ? (index + enabled.length - 1) % enabled.length : undefined;
    if (next === undefined || !enabled[next]) return;
    event.preventDefault();
    choose(enabled[next].id);
  }

  return <div ref={track} className="dg-tabs" role="tablist" aria-label={label} onKeyDown={navigate}
    onPointerMove={move} onLostPointerCapture={event => {
      if (event.pointerId === drag.current?.id) abandon();
    }} onPointerCancel={event => {
      if (event.pointerId === drag.current?.id) abandon();
    }}
    onPointerUp={event => {
      if (drag.current?.id !== event.pointerId) return;
      const id = target(event.clientX);
      if (drag.current.moved && id === undefined) return abandon();
      consumed.current = drag.current.moved;
      cancel();
      if (consumed.current && id !== undefined) choose(id);
    }}>
    {items.map(item => <button key={item.id} type="button" role="tab" title={item.label}
      disabled={item.disabled} aria-controls={item.controls} aria-selected={selected === item}
      tabIndex={selected === item ? 0 : -1} data-highlighted={(preview ?? selected?.id) === item.id || undefined}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || event.ctrlKey || drag.current) return;
        consumed.current = false;
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, moved: false };
      }} onClick={event => {
        if (!event.detail || !consumed.current) choose(item.id);
        consumed.current = false;
      }}>
      <span>{item.icon}{item.count !== undefined &&
        <small style={{ minWidth: String(item.total ?? item.count).length + "ch" }}>{item.count}</small>}</span>
      <TabLabel label={item.label} />
    </button>)}
  </div>;
}

export type SourceItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  accessory?: ReactNode;
  detail?: ReactNode;
  disabled?: boolean;
  menu?: readonly MenuItem[];
};
export type SourceSection = {
  id: string;
  /** Omit the label to render a flat list. */
  label?: string;
  summary?: ReactNode;
  expanded?: boolean;
  items: readonly SourceItem[];
};

function reveal(button: HTMLElement, list: HTMLElement) {
  button.focus({ preventScroll: true });
  const rect = (button.hasAttribute("data-section") ? button.firstElementChild! : button).getBoundingClientRect();
  const bounds = list.getBoundingClientRect();
  const heading = button.closest("[role=group]")?.previousElementSibling;
  const top = bounds.top + (heading?.getBoundingClientRect().height ?? 0);
  if (rect.bottom > bounds.bottom) list.scrollTop += rect.bottom - bounds.bottom;
  else if (rect.top < top) list.scrollTop -= top - rect.top;
}

/** A source list with one Tab stop and optional collapsible sections.
 * Interactive actions belong in the row menu, never inside the row label. */
export function SourceList({ label, sections, selected, onSelect, onToggle, empty }: {
  label: string;
  sections: readonly SourceSection[];
  selected?: string;
  onSelect: (id: string, action: "navigate" | "activate") => void;
  onToggle?: (section: string) => void;
  empty?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const groups = sections.filter(group => group.items.length);
  const visible = groups.flatMap(group => group.label && group.expanded === false ? [] : group.items.filter(item => !item.disabled));
  const tabStop = visible.find(item => item.id === selected) ?? visible[0];
  const firstGroup = groups.find(group => group.label);
  const lastFocus = useRef<HTMLElement | null>(null);

  useLayout(() => {
    // Regrouping can move the focused row into a different subtree.
    const previous = lastFocus.current;
    const list = root.current;
    if (!list || !previous || previous.isConnected || list.closest("[inert], [data-inactive]") ||
        document.activeElement !== document.body) return;
    lastFocus.current = null;
    const next = list.querySelector<HTMLElement>('[tabindex="0"]') ?? list;
    reveal(next, list);
  }, [sections, selected]);

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return;
    const list = event.currentTarget;
    const item = event.target as HTMLElement;
    if (!list.contains(item) || !item.matches('[role="treeitem"]')) return;
    const nodes = Array.from(list.querySelectorAll<HTMLElement>('[role="treeitem"]:not(:disabled)'));
    const index = nodes.indexOf(item);
    if (index < 0) return;
    const group = item.dataset.section;
    const key = event.key;
    let next: HTMLElement | undefined;
    if (key === "Home") next = nodes[0];
    else if (key === "End") next = nodes.at(-1);
    else if (key === "ArrowDown" || key === "ArrowUp") next = nodes[index + (key === "ArrowDown" ? 1 : -1)];
    else if (key === "ArrowLeft" || key === "ArrowRight") {
      if (group !== undefined) {
        const expanded = item.getAttribute("aria-expanded") === "true";
        if (expanded === (key === "ArrowLeft")) onToggle?.(group);
        else if (expanded) next = item.querySelector<HTMLElement>("button.dg-source-row:enabled") ?? undefined;
      } else if (key === "ArrowLeft") next = item.parentElement?.closest<HTMLElement>("[data-section]") ?? undefined;
    } else if (group !== undefined && (key === "Enter" || key === " ")) onToggle?.(group);
    else return;
    event.preventDefault();
    if (next && next !== item) {
      reveal(next, list);
      if (next.dataset.row !== undefined) onSelect(next.dataset.row, "navigate");
    }
  }

  function row(item: SourceItem) {
    const content = <>
      {item.icon && <span className="dg-source-icon">{item.icon}</span>}
      <span className="dg-source-label">
        <span><span>{item.label}</span>{item.accessory}</span>
        {item.detail != null && <small>{item.detail}</small>}
      </span>
    </>;
    const props = {
      type: "button" as const, role: "treeitem", "aria-selected": item.id === selected,
      "data-row": item.id, title: item.label, disabled: item.disabled, tabIndex: item === tabStop ? 0 : -1,
      className: "dg-source-row",
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (event.ctrlKey) return;
        reveal(event.currentTarget, root.current!);
        onSelect(item.id, "activate");
      },
    };
    return item.menu?.length ? <ActionMenu key={item.id} contextOnly label={item.label} items={item.menu}>
      {({ "aria-expanded": open, ...trigger }) =>
        <button {...trigger} {...props} data-menu-open={open || undefined}>{content}</button>}
    </ActionMenu> : <button key={item.id} {...props}>{content}</button>;
  }
  return <div className="dg-sources" ref={root} tabIndex={-1} role={groups.length ? "tree" : "status"}
    aria-label={label} onKeyDown={keys} onFocus={event => { lastFocus.current = event.target; }}
    onBlur={event => {
      if (event.relatedTarget || event.target.isConnected) lastFocus.current = null;
    }}>
    {!groups.length ? empty : groups.map(group => {
      if (!group.label) return group.items.map(row);
      const expanded = group.expanded !== false;
      return <div key={group.id} role="treeitem" aria-label={group.label} aria-expanded={expanded}
        tabIndex={!tabStop && group === firstGroup ? 0 : -1} data-section={group.id}>
        <div className="dg-source-heading" onClick={event => {
          const branch = event.currentTarget.parentElement!;
          branch.focus({ preventScroll: true });
          onToggle?.(group.id);
        }}>
          {onToggle && <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="m4 2 4 4-4 4" /></svg>}
          <span>{group.label}</span>{group.summary}
        </div>
        {expanded && <div role="group">{group.items.map(row)}</div>}
      </div>;
    })}
  </div>;
}

export function Progress({ label, value, ring, className }: {
  label: string; value: number; ring?: boolean; className?: string;
}) {
  const percent = Math.floor(Math.min(1, Math.max(0, value)) * 100);
  return <span className={className ? "dg-progress " + className : "dg-progress"} role="progressbar"
    aria-label={label} aria-valuenow={percent} title={percent + "%"} data-ring={ring || undefined}>
    {ring ? <svg width="15" height="15" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="7.5" />
      <circle cx="9" cy="9" r="7.5" pathLength="100" strokeDasharray={percent + " 100"} />
    </svg> : <span style={{ width: percent + "%" }} />}
  </span>;
}

/** Persistent header, optional navigation column and an independently scrolling body. */
export function DetailPane({ header, toolbar, navigation, children, label }: {
  header: ReactNode; toolbar?: ReactNode; navigation?: ReactNode; children: ReactNode; label: string;
}) {
  return <section className="dg-detail" aria-label={label}>
    <div className="dg-detail-heading">{header}</div>
    {toolbar && <div className="dg-detail-toolbar">{toolbar}</div>}
    <div className="dg-detail-split">
      {navigation && <div className="dg-detail-navigation">{navigation}</div>}
      <div className="dg-detail-content" tabIndex={0}>{children}</div>
    </div>
  </section>;
}
