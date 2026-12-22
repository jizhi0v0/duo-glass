import { Checkbox, FormGroup, FormRow, InfoButton, Picker, Stepper } from "@duoupdater/glass/forms";
import { SearchField, SidebarList, SidebarToggle, ToolbarButton } from "@duoupdater/glass/navigation";
import { Window, WindowControls } from "@duoupdater/glass/window";
import "@duoupdater/glass/forms.css";
import "@duoupdater/glass/navigation.css";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import { useRef, useState } from "react";
import type { PreviewFrame } from "./useWindowScene";

const groups = [
  { id: "navigation", label: "Navigation", items: [
    { id: "search", label: "Search field" },
    { id: "sidebar", label: "Sidebar list" },
    { id: "button", label: "Toolbar button" },
    { id: "lights", label: "Window controls" },
  ] },
  { id: "forms", label: "Forms", items: [
    { id: "checkbox", label: "Checkbox" },
    { id: "picker", label: "Picker" },
    { id: "info", label: "Help tooltip" },
    { id: "stepper", label: "Stepper" },
    { id: "row", label: "Form row" },
    { id: "group", label: "Form group" },
  ] },
];
const colors = [{ value: "blue", label: "Blue" }, { value: "green", label: "Green" }, { value: "red", label: "Red", disabled: true }];

function Sample({ id, markDirty }: { id: string; markDirty: () => void }) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(true);
  const [icons, setIcons] = useState(true);
  const [count, setCount] = useState(3);
  const [color, setColor] = useState("blue");
  const [action, setAction] = useState("");
  const [align, setAlign] = useState("Left");
  const checkbox = <Checkbox label="Show labels" checked={checked} onChange={setChecked} />;
  const picker = <Picker label="Color" value={color} options={colors} onChange={setColor} />;
  return <div className="component-sample" onChange={markDirty} onClick={markDirty}
    onKeyDown={event => { if (event.key !== "Tab") markDirty(); }}>
    {id === "search" && <SearchField label="Search" value={value} onChange={setValue} />}
    {id === "sidebar" && <SidebarList label="Colors" groups={[{ id: "colors", label: "Colors",
      items: colors.map(item => ({ ...item, id: item.value, detail: item.value })) }]} selected={color} onSelect={setColor} />}
    {id === "button" && <Window.Group>
      {[AlignLeft, AlignCenter, AlignRight].map((Icon, index) => {
        const label = ["Left", "Center", "Right"][index];
        return <ToolbarButton key={label} label={label} aria-pressed={align === label} onClick={() => setAlign(label)}><Icon size={16} /></ToolbarButton>;
      })}
    </Window.Group>}
    {id === "lights" && <div className="example-lights">
      <WindowControls title="Sample" onAction={setAction} />
      <output>{action}</output>
    </div>}
    {id === "checkbox" && <div className="example-checks">
      {checkbox}
      <Checkbox label="Show icons" description="Include an icon beside each label." disabled={!checked}
        checked={icons} onChange={setIcons} />
    </div>}
    {id === "picker" && picker}
    {id === "info" && <span>Label color <InfoButton label="About label color"
      text="The label color applies to new documents. Existing documents keep their current color." /></span>}
    {id === "stepper" && <Stepper label={`Columns · ${count}`} min={1} max={6} value={count} onChange={setCount} />}
    {id === "row" && <FormRow description="Used for new documents.">{picker}</FormRow>}
    {id === "group" && <FormGroup heading="Appearance" footer="Applies to new documents.">
      <FormRow>{checkbox}</FormRow>
      <FormRow description="Turn on labels to choose a color."><Picker trailing label="Label color" disabled={!checked}
        options={colors} value={color} onChange={setColor} /></FormRow>
    </FormGroup>}
  </div>;
}

export function Components({ item }: { item: PreviewFrame }) {
  const side = useRef<HTMLDivElement>(null);
  const selected = item.example ?? "checkbox";
  const title = groups.flatMap(group => group.items).find(row => row.id === selected)!.label;
  const query = item.search!.query.trim().toLowerCase();
  const filtered = groups.map(group => ({ ...group, items: group.items.filter(row => row.label.toLowerCase().includes(query)) }));
  return <>
    <Window.Sidebar inert={!item.sidebar} onFocus={() => item.act("focus")}>
      <span data-grip="move" />
      <div className="dg-source" ref={side}>
        <SearchField label="Find a component" value={item.search!.query} onChange={item.search!.change} />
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
        <Sample key={selected} id={selected} markDirty={() => { if (!item.example) item.selectExample(selected); }} />
      </Window.Content>
    </Window.Main>
  </>;
}
