"use client";

import { useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";

export function SearchField({ label, value, onChange, placeholder = "Search", clearLabel = "Clear search", ...props }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  clearLabel?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return <div className="dg-search">
    <label>
      <svg aria-hidden="true" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="5" /><path d="m10.3 10.3 4 4" /></svg>
      <input ref={input} type="search" aria-label={label} placeholder={placeholder} value={value}
        autoComplete="off" spellCheck={false} {...props} onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          if (value) onChange("");
          else e.currentTarget.blur();
        }} />
    </label>
    {value && <button type="button" tabIndex={-1} disabled={props.disabled} aria-label={clearLabel} onClick={() => {
      onChange("");
      input.current?.focus({ preventScroll: true });
    }}>
      <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m5 5 6 6m0-6-6 6" /></svg>
    </button>}
  </div>;
}

export function ToolbarButton({ label, className, ...props }: Omit<ComponentPropsWithoutRef<"button">, "aria-label"> & { label: string }) {
  return <button type="button" className={className ? `dg-tool ${className}` : "dg-tool"} aria-label={label} {...props} />;
}

export function SidebarToggle({ expanded, onChange, label = expanded ? "Hide sidebar" : "Show sidebar" }: {
  expanded: boolean;
  onChange: (expanded: boolean) => void;
  label?: string;
}) {
  return <ToolbarButton className="dg-sidebar-toggle" label={label} aria-expanded={expanded} onClick={() => onChange(!expanded)}>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <rect x="1.1" y="3" width="17.8" height="14" rx="2.8" />
      <path d="M7.6 3v14M3.6 6h1.6m-1.6 2h1.6m-1.6 2h1.6" strokeLinecap="round" />
    </svg>
  </ToolbarButton>;
}

export type SidebarItem = { id: string; label: string; detail?: string; icon?: ReactNode; disabled?: boolean };
export type SidebarGroup = { id: string; label: string; items: readonly SidebarItem[] };

/** One tab stop for the entire source list. Arrow keys follow enabled rows across groups. */
export function SidebarList({ label, groups, selected, onSelect, empty }: {
  label: string;
  groups: readonly SidebarGroup[];
  selected: string;
  onSelect: (id: string, action: "navigate" | "activate") => void;
  empty?: ReactNode;
}) {

  const rows = groups.flatMap(group => group.items);
  const enabled = rows.filter(row => !row.disabled);
  const tabStop = enabled.find(row => row.id === selected) ?? enabled[0];
  if (!rows.length) return <div className="dg-empty" role="status">{empty}</div>;

  function select(node: HTMLButtonElement, id: string, action: "navigate" | "activate") {
    node.focus({ preventScroll: true });
    const parent = node.closest(".dg-list")!;
    const box = node.getBoundingClientRect();
    const area = parent.getBoundingClientRect();
    if (box.bottom > area.bottom) parent.scrollTop += box.bottom - area.bottom;
    else if (box.top < area.top) parent.scrollTop -= area.top - box.top;
    onSelect(id, action);
  }

  // Firefox otherwise adds a Tab stop for the scroll container itself.
  return <div role="listbox" tabIndex={-1} aria-label={label} className="dg-list"
    onKeyDown={e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
      const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="option"]:enabled'));
      const index = buttons.indexOf(e.target as HTMLButtonElement);
      if (index < 0) return;
      const next = e.key === "ArrowDown" ? index + 1 : e.key === "ArrowUp" ? index - 1 :
        e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 : null;
      if (next === null) return;
      e.preventDefault();
      if (buttons[next] && next !== index) select(buttons[next], enabled[next].id, "navigate");
    }}>
    {groups.map(group => group.items.length > 0 && <div key={group.id} role="group" aria-label={group.label}>
      <div className="dg-list-heading" aria-hidden="true">{group.label}</div>
      {group.items.map(row => <button type="button" key={row.id} role="option" aria-selected={row.id === selected}
        disabled={row.disabled} tabIndex={row === tabStop ? 0 : -1} title={row.label}
        onClick={e => select(e.currentTarget, row.id, "activate")}>
        {row.icon}
        <span className="dg-list-label"><span>{row.label}</span>{row.detail && <small>{row.detail}</small>}</span>
      </button>)}
    </div>)}
  </div>;
}
