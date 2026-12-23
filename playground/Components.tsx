import { Checkbox, FormGroup, FormRow, InfoButton, Picker, SegmentedControl, Stepper, TextField } from "@duoupdater/glass/forms";
import { SearchField, SidebarList, SidebarToggle, ToolbarButton } from "@duoupdater/glass/navigation";
import { Window, WindowControls } from "@duoupdater/glass/window";
import { ActionMenu, Sheet, Alert, Popover } from "@duoupdater/glass/overlays";
import "@duoupdater/glass/overlays.css";
import "@duoupdater/glass/navigation.css";
import { DetailPane, Progress, SourceList, TabStrip } from "@duoupdater/glass/collections";
import "@duoupdater/glass/collections.css";
import { AlignCenter, AlignLeft, AlignRight, Archive, FileText, Files, Star } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { currentExample, filterExamples } from "./componentCatalog";
import { StackSample } from "./StackSample";
import type { PreviewFrame } from "./useWindowScene";

const colors = [{ value: "blue", label: "Blue" }, { value: "green", label: "Green" }, { value: "red", label: "Red", disabled: true }];

function Sample({ id, markDirty }: { id: string; markDirty: () => void }) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(true);
  const [icons, setIcons] = useState(true);
  const [count, setCount] = useState(3);
  const [color, setColor] = useState("blue");
  const [action, setAction] = useState("");
  const [align, setAlign] = useState("Left");
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState(color);
  const [section, select] = useState("all");
  const [file, choose] = useState("brief");
  const [folded, fold] = useState<readonly string[]>([]);
  const files = [{ id: "brief", label: "Design brief", detail: "Edited today" },
    { id: "index", label: "Index", detail: "Updated yesterday" }];
  const checkbox = <Checkbox label="Show labels" checked={checked} onChange={setChecked} />;
  const picker = <Picker label="Color" value={color} options={colors} onChange={setColor} />;
  return <div className="component-sample" onChange={markDirty} onClick={markDirty}
    onKeyDown={event => { if (event.key !== "Tab") markDirty(); }}>
    {id === "tabs" && <>
      <TabStrip label="Files" items={[
        { id: "all", label: "All", icon: <Files size={14} />, count: 28 },
        { id: "starred", label: "Starred", icon: <Star size={14} />, count: 4 },
        { id: "shared", label: "Shared", icon: <FileText size={14} />, count: 0, disabled: true },
        { id: "archive", label: "Archive", icon: <Archive size={14} />, count: 12 },
      ]} value={section} onChange={select} />
      <output>{section === "all" ? "28 documents" : section === "starred" ? "4 favorites" : "12 archived documents"}</output>
    </>}
    {id === "sources" && <>
      <SourceList label="Library" selected={file} onSelect={choose}
        onToggle={name => fold(folded.includes(name) ? folded.filter(id => id !== name) : [...folded, name])}
        sections={[
          { id: "recent", label: "Recent", summary: <small>2</small>, expanded: !folded.includes("recent"),
            items: files.map(f => ({ ...f, icon: <FileText size={18} />, menu: [
              { label: "Preview", action: () => setAction(f.label) },
            ] })) },
          { id: "older", label: "Archive", expanded: !folded.includes("older"), items: [
            { id: "offline", label: "Offline", disabled: true }, { id: "memo", label: "Memo", icon: <Archive size={18} /> },
          ] },
        ]} />
      {action && <output>Preview · {action}</output>}
    </>}
    {id === "progress" && <div className="progress-sample">
      <Progress label="Export" value={count / 10} />
      <Progress label="Upload" ring value={count / 10} />
      <Stepper label={count * 10 + "%"} min={0} max={10} value={count} onChange={setCount} />
    </div>}
    {id === "detail" && <DetailPane label="Reader" header={<strong>Documents</strong>}
      navigation={<SidebarList label="Documents" groups={[{ id: "files", label: "", items: files }]}
        selected={file} onSelect={choose} />}>
      <strong>{file === "brief" ? "Design brief" : "Index"}</strong>
      <p>{file === "brief" ? "Keep the captions near their illustrations." : "1. Introduction · 2. Illustrations"}</p>
    </DetailPane>}
    {id === "search" && <SearchField label="Search" value={value} onChange={setValue} />}
    {id === "sidebar" && <SidebarList label="Colors" groups={[{ id: "colors", label: "Colors",
      items: colors.map(item => ({ ...item, id: item.value, detail: item.value })) }]} selected={color} onSelect={setColor} />}
    {id === "button" && <Window.Group>
      {[AlignLeft, AlignCenter, AlignRight].map((Icon, index) => {
        const label = ["Left", "Center", "Right"][index];
        return <ToolbarButton key={label} label={label} aria-pressed={align === label} onClick={() => setAlign(label)}><Icon size={16} /></ToolbarButton>;
      })}
    </Window.Group>}
    {id === "stack" && <StackSample />}
    {id === "lights" && <div className="example-lights">
      <WindowControls title="Sample" onAction={setAction} />
      <output>{action}</output>
    </div>}
    {id === "menu" && <div className="example-checks">
      <ActionMenu label="Document actions" items={[
        { label: "Duplicate", action: () => setAction("Duplicated") },
        { label: "Export", disabled: true, action: () => setAction("Exported") },
        { label: "Label", dividerBefore: true, items: colors.map(option => ({
          label: option.label, checked: color === option.value, disabled: option.disabled,
          action: () => { setColor(option.value); setAction(option.label); },
        })) },
      ]}>{trigger => <button type="button" className="dg-button" {...trigger}>Actions ⌄</button>}</ActionMenu>
      <output>{action}</output>
    </div>}
    {id === "popover" && <div className="example-checks">
      <Popover label="Label options" trigger="Label options…" className="dg-button">
        <FormGroup heading="Labels">
          <FormRow>{checkbox}</FormRow><FormRow>{picker}</FormRow>
          <FormRow>
            <ActionMenu label="Preset" items={[
              { label: "Ocean", action: () => setColor("blue") },
              { label: "Forest", action: () => setColor("green") },
            ]}>{trigger => <button type="button" {...trigger} className="dg-button">Preset</button>}</ActionMenu>
          </FormRow>
        </FormGroup>
      </Popover>
      <output>{checked ? colors.find(c => c.value === color)!.label : "Hidden"}</output>
    </div>}
    {(id === "sheet" || id === "alert") && <div className="example-checks">
      <button type="button" className="dg-button" onClick={event => {
        event.currentTarget.focus({ preventScroll: true });
        if (id === "sheet") { setDraft(color); setOpen(true); }
        else setConfirm(true);
      }}>{id === "sheet" ? "Edit label…" : "Remove label…"}</button>
      <output>{action}</output>
      <Sheet open={open} title="Edit label" onCancel={() => setOpen(false)} width={360}>
        <Picker label="Color" value={draft} options={colors} onChange={setDraft} />
        <div className="dg-sheet-actions">
          <button type="button" className="dg-button" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" className="dg-button" data-primary="" onClick={() => {
            setColor(draft); setAction(colors.find(c => c.value === draft)!.label); setOpen(false);
          }}>Apply</button>
        </div>
      </Sheet>
      <Alert open={confirm} title="Remove label?" message="The document will keep its contents."
        onCancel={() => setConfirm(false)}>
        <button className="dg-button" type="button" data-danger="" onClick={() => {
          setAction("Label removed"); setConfirm(false);
        }}>Remove</button>
        <button className="dg-button" type="button" data-initial-focus="" onClick={() => setConfirm(false)}>Cancel</button>
      </Alert>
    </div>}
    {id === "checkbox" && <div className="example-checks">
      {checkbox}
      <Checkbox label="Show icons" description="Include an icon beside each label." disabled={!checked}
        checked={icons} onChange={setIcons} />
    </div>}
    {id === "picker" && picker}
    {id === "info" && <span>Label color <InfoButton label="About label color"
      text="The label color applies to new documents. Existing documents keep their current color." /></span>}
    {id === "text" && <>
      <TextField label="Document name" placeholder="Document name" value={value} onChange={e => setValue(e.target.value)} />
      <output>{value}</output>
    </>}
    {id === "segments" && <SegmentedControl label="Color" value={color} options={colors} onChange={setColor} />}
    {id === "stepper" && <Stepper label={`Columns · ${count}`} min={1} max={6} value={count} onChange={setCount} />}
    {id === "row" && <FormRow description="Used for new documents.">{picker}</FormRow>}
    {id === "group" && <FormGroup heading="Appearance" footer="Applies to new documents."
      accessory={<InfoButton label="About appearance" text="These options set the defaults for new documents." />}>
      <FormRow>{checkbox}</FormRow>
      <FormRow description="Turn on labels to choose a color."><Picker trailing label="Label color" disabled={!checked}
        options={colors} value={color} onChange={setColor} /></FormRow>
    </FormGroup>}
  </div>;
}

export function Components({ item }: { item: PreviewFrame }) {
  const side = useRef<HTMLDivElement>(null);
  const { id: selected, label: title } = currentExample(item.example?.id);
  const query = item.search!.query;
  const filtered = filterExamples(query);
  // Reveal each selection, including a repeat after scrolling away. Only
  // the id keys the sample so selecting it again keeps local edits.
  useLayoutEffect(() => {
    if (!item.sidebar) return;
    const list = side.current?.querySelector(".dg-list");
    const row = list?.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
    if (!list || !row) return;
    const area = list.getBoundingClientRect();
    if (row.top < area.top || row.bottom > area.bottom - 5) {
      list.scrollTop += row.top - area.top - (area.height - row.height) / 2;
    }
  }, [item.example, item.sidebar, query]);
  return <>
    <Window.Sidebar inert={!item.sidebar} onFocus={() => item.act("focus")}>
      <span data-grip="move" />
      <div className="dg-source" ref={side}>
        <SearchField label="Find a component" value={query} onChange={item.search!.change} />
        <SidebarList label="Components" groups={filtered} selected={selected} empty="No matching components"
          onSelect={(id, action) => {
            item.selectExample(id);
            if (item.compact && action === "activate") {
              side.current?.closest(".dg-frame")?.querySelector<HTMLButtonElement>(".dg-sidebar-toggle")?.focus({ preventScroll: true });
              item.showSidebar(false);
            }
          }} />
      </div>
    </Window.Sidebar>
    <SidebarToggle expanded={item.sidebar} onChange={item.showSidebar} />
    <Window.Main inert={item.compact && item.sidebar}>
      <Window.Toolbar><span>{title}</span></Window.Toolbar>
      <Window.Content className="component-stage">
        <Sample key={selected} id={selected} markDirty={item.markSampleEdited} />
      </Window.Content>
    </Window.Main>
  </>;
}
