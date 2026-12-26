import { SidebarList } from "@duoupdater/glass/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, CodeXml, Search, X } from "lucide-react";
import { useId, useLayoutEffect, useState } from "react";
import { currentExample, examples, filterExamples } from "./componentCatalog";
import { CodeSample } from "./CodeSample";
import { useInspectorDialog } from "./useInspectorDialog";
import type { PreviewFrame } from "./useWindowScene";

function ComponentBrowser({ selected, choose, close }: {
  selected: string;
  choose: (id: string) => void;
  close: () => void;
}) {
  const { ref: dialog, onCancel } = useInspectorDialog(close);
  const hint = useId();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(selected);
  const groups = filterExamples(query);
  const rows = groups.flatMap(group => group.items);
  const current = rows.find(row => row.id === cursor) ?? rows[0];

  useLayoutEffect(() => {
    const row = dialog.current!.querySelector('[aria-selected="true"]');
    row?.closest('[role="group"]')?.scrollIntoView({ block: "start" });
    row?.scrollIntoView({ block: "nearest" });
  }, [query]);

  // The keyboard can shrink the dialog after focus and selection settle.
  useLayoutEffect(() => {
    const node = dialog.current!;
    const observer = new ResizeObserver(() => {
      node.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function pick(id: string) {
    close();
    choose(id);
  }

  return (
    <dialog ref={dialog} className="component-browser" aria-label="Browse components" onCancel={onCancel}>
      <div className="row">
        <label>
          <Search aria-hidden="true" />
          <input type="text" role="searchbox" aria-label="Search components" placeholder="Name, group or export"
            aria-describedby={hint}
            autoComplete="off" spellCheck={false} value={query}
            onChange={event => { setQuery(event.target.value); setCursor(event.target.value.trim() ? "" : selected); }}
            onKeyDown={event => {
              if (!current || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
              if (event.key === "Enter") {
                event.preventDefault();
                pick(current.id);
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                dialog.current!.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
              }
            }} />
        </label>
      </div>
      <span hidden id={hint}>Search by name, group or export. Press Down Arrow to browse, Enter to select or Escape to cancel.</span>
      <SidebarList label="Matching components" groups={groups} selected={current?.id ?? ""}
        empty="No matching components" onSelect={(id, action) => action === "activate" ? pick(id) : setCursor(id)} />
      <div className="browser-footer">
        <span role="status">{rows.length} {rows.length === 1 ? "component" : "components"}</span>
        <span aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> Navigate <kbd>↵</kbd> Select</span>
      </div>
      <button aria-label="Close" onClick={close}><X /></button>
    </dialog>
  );
}

export function ComponentPicker({ item }: { item: PreviewFrame }) {
  const [browsing, setBrowsing] = useState(false);
  const selected = currentExample(item.example?.id);
  const index = examples.indexOf(selected);

  function choose(id: string) {
    item.act("focus");
    const search = item.search!;
    if (!filterExamples(search.query).some(group => group.items.some(row => row.id === id))) search.change("");
    item.selectExample(id);
    if (item.compact) item.showSidebar(false);
  }

  return (
    <>
      <div className="component-picker">
        <button className="component-choice" aria-haspopup="dialog" onClick={event => {
          // Safari needs a focused opener for the native dialog to return focus after a click.
          event.currentTarget.focus({ preventScroll: true });
          setBrowsing(true);
        }}
          aria-label={`Browse components, ${selected.group}, ${selected.label}`} title="Browse components">
          <Search aria-hidden="true" />
          <span aria-live="polite"><small>{selected.group} · {index + 1} / {examples.length}</small>{selected.label}</span>
        </button>
        <div role="group" aria-label="Cycle components">
          <button aria-label="Previous component" title="Previous component"
            onClick={() => choose(examples[(index + examples.length - 1) % examples.length].id)}><ChevronLeft /></button>
          <button aria-label="Next component" title="Next component"
            onClick={() => choose(examples[(index + 1) % examples.length].id)}><ChevronRight /></button>
        </div>
      </div>
      <details className="component-imports">
        <summary tabIndex={0}><CodeXml aria-hidden="true" />Import {selected.symbol}<ChevronDown aria-hidden="true" /></summary>
        <CodeSample key={selected.id} text={selected.imports} label="imports" />
      </details>
      {browsing && <ComponentBrowser selected={selected.id} choose={choose} close={() => setBrowsing(false)} />}
    </>
  );
}
