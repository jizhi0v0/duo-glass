import { WindowSurface, type WindowDrag } from "@duoupdater/glass/desktop";
import "@duoupdater/glass/desktop.css";
import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/window.css";
import { useRef } from "react";
import { variables } from "./Preview";
import { Components } from "./Components";
import type { PreviewFrame } from "./useWindowScene";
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
    <div className="dg-field settings-search" data-fold-content="">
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

export type Drag = WindowDrag;

export function WindowPreview({ item, mode, active, covered, setDrag }: {
  item: PreviewFrame;
  mode: "light" | "dark";
  active: boolean;
  covered: boolean;
  setDrag: (drag: Drag | null) => void;
}) {
  const { title, values, sidebar, act } = item;
  const settings = title === "Settings";
  const example = title === "Components";
  return (
    <WindowSurface item={item} appearance={mode} active={active} covered={covered} setDrag={setDrag}
      label={settings ? "System Settings window" : title + " window"} describedBy="window-help"
      className="finder-window"
      behavior={example ? "tile" : settings ? "vertical" : "fullscreen"} style={variables(values)}
      focusAfterDismiss={stage => stage.querySelector<HTMLElement>('.finder-window[data-front=true]:not([inert])')
        ?? stage.querySelector<HTMLElement>(`[data-target="${title}"]`)}>
      {example ? <Components item={item} /> : <>
        <Window.Sidebar aria-hidden={!sidebar} onFocus={() => act("focus")}>
          <span data-grip="move" />
          {item.search && <SettingsSearch {...item.search} />}
        </Window.Sidebar>
        <Window.Main>
          {settings ? <Window.Toolbar aria-hidden="true"><History /></Window.Toolbar> : <FinderToolbar title={title} />}
          <Window.Content />
        </Window.Main>
        {!settings && <span data-grip="divider" />}
      </>}
    </WindowSurface>
  );
}
