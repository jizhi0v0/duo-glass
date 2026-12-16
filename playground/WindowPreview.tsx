import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/window.css";
import { variables, type Settings } from "./Preview";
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

export function WindowPreview({ settings, mode, wallpaper, active, sidebar, sidebarLimit, activate }: {
  settings: Settings;
  mode: "light" | "dark";
  wallpaper: string;
  active: boolean;
  sidebar: boolean;
  sidebarLimit: number;
  activate: (active: boolean) => void;
}) {
  return (
    <section className={`stage finder-stage ${wallpaper}`} aria-label="Window preview"
      onClick={event => activate(event.target !== event.currentTarget)}>
      <Window active={active} appearance={mode} style={variables(settings.frame)}
        role="img" aria-label="Empty Documents window">
        {sidebar && <Window.Sidebar style={{ maxWidth: sidebarLimit }} />}
        <Window.Main>
          <FinderToolbar />
          <Window.Content />
        </Window.Main>
      </Window>
    </section>
  );
}
