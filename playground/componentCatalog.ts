type Example = { id: string; label: string; symbol: string; entry?: string };

const groups: { id: string; label: string; items: Example[] }[] = [
  { id: "forms", label: "Forms", items: [
    { id: "checkbox", label: "Checkbox", symbol: "Checkbox" },
    { id: "text", label: "Text field", symbol: "TextField" },
    { id: "segments", label: "Segmented control", symbol: "SegmentedControl" },
    { id: "picker", label: "Picker", symbol: "Picker" },
    { id: "info", label: "Help tooltip", symbol: "InfoButton" },
    { id: "stepper", label: "Stepper", symbol: "Stepper" },
    { id: "row", label: "Form row", symbol: "FormRow" },
    { id: "group", label: "Form group", symbol: "FormGroup" },
  ] },
  { id: "navigation", label: "Navigation", items: [
    { id: "search", label: "Search field", symbol: "SearchField" },
    { id: "sidebar", label: "Sidebar list", symbol: "SidebarList" },
    { id: "button", label: "Toolbar button", symbol: "ToolbarButton" },
    { id: "lights", label: "Window controls", symbol: "WindowControls", entry: "window" },
    { id: "stack", label: "Window stack", symbol: "useWindowStack", entry: "desktop" },
  ] },
  { id: "overlays", label: "Overlays", items: [
    { id: "menu", label: "Action menu", symbol: "ActionMenu" },
    { id: "popover", label: "Interactive popover", symbol: "Popover" },
    { id: "sheet", label: "Sheet", symbol: "Sheet" },
    { id: "alert", label: "Alert", symbol: "Alert" },
  ] },
  { id: "collections", label: "Collections", items: [
    { id: "tabs", label: "Tab strip", symbol: "TabStrip" },
    { id: "sources", label: "Source list", symbol: "SourceList" },
    { id: "progress", label: "Progress", symbol: "Progress" },
    { id: "detail", label: "Detail pane", symbol: "DetailPane" },
  ] },
];

export const examples = groups.flatMap(group => group.items.map(item => {
  const source = "@duoupdater/glass/" + (item.entry ?? group.id);
  const code = `import { ${item.symbol} } from "${source}";`;
  // The stack hook has no visual surface of its own.
  const imports = item.symbol === "useWindowStack" ? code : code + `\nimport "${source}.css";`;
  return { ...item, group: group.label, imports };
}));

export function currentExample(id = "checkbox") {
  return examples.find(item => item.id === id)!;
}

export function filterExamples(search: string) {
  const query = search.trim().toLowerCase();
  return groups.map(group => group.label.toLowerCase().includes(query) ? group : {
    ...group, items: group.items.filter(item =>
      item.label.toLowerCase().includes(query) || item.symbol.toLowerCase().includes(query)),
  });
}
