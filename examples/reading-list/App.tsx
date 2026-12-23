import { useEffect, useRef, useState } from "react";
import { Window } from "@duoupdater/glass/window";
import {
  applicationLayout, useWindowStack, WindowSurface,
  type Bounds, type Size, type SurfaceState, type Tile, type WindowDrag,
} from "@duoupdater/glass/desktop";
import { DetailPane, Progress, SourceList, TabStrip } from "@duoupdater/glass/collections";
import { Checkbox, FormGroup, FormRow, InfoButton, Stepper } from "@duoupdater/glass/forms";
import { SearchField } from "@duoupdater/glass/navigation";
import { ActionMenu, Sheet } from "@duoupdater/glass/overlays";

const guides = [
  { id: "shore", title: "Tidal pools", place: "The shoreline", chapters: 8, read: 2, favorite: true,
    text: "Watch a single pool as the tide retreats. Its inhabitants find shade in cracks, beneath loose stones and among the fronds of sea lettuce." },
  { id: "trail", title: "The high trail", place: "Above the tree line", chapters: 6, read: 3, favorite: false,
    text: "The last trees grow low to the ground. Above them, a bright strip of alpine flowers follows the edge of the melting snow." },
  { id: "sky", title: "After dusk", place: "The night sky", chapters: 10, read: 7, favorite: true,
    text: "Start with the first bright point above the horizon. Sketch a nearby landmark, then return an hour later and mark what has moved." },
];

function Library({ compact }: { compact: boolean }) {
  const [books, setBooks] = useState(guides);
  const navigation = useRef<HTMLDivElement>(null);
  const [shelf, setShelf] = useState("all");
  const [query, search] = useState("");
  const [choice, select] = useState(books[0].id);
  const [draft, edit] = useState(books[0]);
  const [editing, showEditor] = useState(false);
  const visible = books.filter(book => (shelf === "all" || book.favorite) &&
    book.title.toLowerCase().includes(query.toLowerCase().trim()));
  const book = visible.find(entry => entry.id === choice) ?? visible[0];

  function save(next: typeof guides[number]) {
    setBooks(previous => previous.map(entry => entry.id === next.id ? next : entry));
    showEditor(false);
  }

  const shelves = <div ref={navigation} className="shelves">
    <TabStrip label="Shelf" value={shelf} onChange={setShelf}
      items={[
        { id: "all", label: "All", count: books.length },
        { id: "favorites", label: "Favorites", count: books.filter(entry => entry.favorite).length },
      ]} />
    <SourceList label="Guides" selected={book?.id} onSelect={select} empty={<p>No matching guides</p>}
      sections={[{ id: "guides", items: visible.map(entry => ({
        id: entry.id, label: entry.title, detail: entry.place,
        icon: <span className={"swatch " + entry.id} />,
      })) }]} />
  </div>;

  return <>
    {!compact && <Window.Sidebar><div data-grip="move" />{shelves}</Window.Sidebar>}
    <Window.Main>
      <Window.Toolbar>
        <span>Reading List</span>
        <SearchField label="Find a guide" value={query} onChange={search} />
      </Window.Toolbar>
      <Window.Content className="library">
        {compact && shelves}
        {book && <DetailPane label="Guide" header={<div className="heading">
          <strong>{book.title}</strong>
          <ActionMenu label="Reading options" items={[
            { label: "Edit progress…", action: () => { edit(book); showEditor(true); } },
            { label: book.read === book.chapters ? "Start again" : "Mark as read",
              action: () => save({ ...book, read: book.read === book.chapters ? 0 : book.chapters }) },
          ]}>
            {props => <button type="button" className="dg-button" {...props}>Options</button>}
          </ActionMenu>
        </div>}>
          <div className={"cover " + book.id}><span>{book.place}</span></div>
          <p>{book.read} of {book.chapters} chapters</p>
          <Progress label="Chapters read" value={book.read / book.chapters} />
          <p className="excerpt">{book.text}</p>
        </DetailPane>}
      </Window.Content>
      <Sheet open={editing} title="Edit progress" onCancel={() => showEditor(false)} width={360}
        onAfterClose={() => {
          // The trigger disappears when the last matching favorite is removed.
          if (!book) navigation.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected=true]')?.focus();
        }}>
        <FormGroup heading={draft.title}>
          <FormRow>
            <Stepper label={draft.read + " of " + draft.chapters + " chapters"} value={draft.read}
              min={0} max={draft.chapters} onChange={read => edit({ ...draft, read })} />
          </FormRow>
          <FormRow>
            <Checkbox label="Favorite" checked={draft.favorite} onChange={favorite => edit({ ...draft, favorite })}
              accessory={<InfoButton label="About favorites" text="Favorites appear on both shelves." />} />
          </FormRow>
        </FormGroup>
        <div className="actions">
          <button type="button" className="dg-button" onClick={() => showEditor(false)}>Cancel</button>
          <button type="button" className="dg-button" data-primary="" data-initial-focus=""
            onClick={() => save(draft)}>Save</button>
        </div>
      </Sheet>
    </Window.Main>
  </>;
}

const size = { width: 690, height: 480, minWidth: 380, minHeight: 360, sidebarWidth: 220 };

export function App() {
  const stage = useRef<HTMLElement>(null);
  const [viewport, resize] = useState<Size>();
  const canvas = viewport ?? { width: 960, height: 660 };
  const [position, move] = useState<Bounds | null>(null);
  const [tile, arrange] = useState<Tile | "fill">();
  const [drag, setDrag] = useState<WindowDrag | null>(null);
  const stack = useWindowStack<"library">("library");
  const state = stack.states.get("library");
  const hidden = state === "open" ? undefined : state;
  const slot = { x: (canvas.width - 196) / 2, y: canvas.height - 54, width: 196, height: 38 };
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => resize({ width, height }));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  // Only a committed drag replaces the saved frame. Tiling is reversible.
  const bounds = drag?.draft && "bounds" in drag.draft ? drag.draft.bounds : null;
  const layout = applicationLayout(canvas, bounds ?? position,
    canvas.width < 540 ? { ...size, height: 650 } : size, bounds ? undefined : tile);
  const compact = layout.bounds.width < 540;
  const surface: SurfaceState = {
    title: "Reading List", front: !!stack.front, hidden, slot,
    layout, placement: position, grab: drag?.grab ?? null, sidebar: !compact, fullscreen: false,
    zoomed: tile === "fill", tile: tile === "fill" ? undefined : tile,
    act(action) {
      if (action === "focus") stack.show("library");
      else if (action === "close") stack.dismiss("library");
      else if (action === "minimize") stack.dismiss("library", "minimized");
      else if (action === "zoom") arrange(tile === "fill" ? undefined : "fill");
      else if (action !== "fullscreen" && action !== "exit") arrange(action);
    },
    commit(next) {
      if ("bounds" in next) {
        move(next.bounds);
        arrange(undefined);
      }
    },
  };
  return <main ref={stage} data-dg-desktop="" data-unmeasured={viewport ? undefined : ""}>
    <WindowSurface item={surface} label="Reading List" behavior="tile" active={!!stack.active}
      setDrag={setDrag} focusAfterDismiss={root => root.querySelector(".launcher")}>
      <Library compact={compact} />
    </WindowSurface>
    <button type="button" className="launcher" hidden={!hidden}
      style={{ width: slot.width, height: slot.height, left: slot.x, top: slot.y }} onClick={() => stack.show("library")}>
      <span className="swatch shore" aria-hidden="true" />
      {hidden === "minimized" ? "Restore" : "Open"} Reading List
    </button>
  </main>;
}
