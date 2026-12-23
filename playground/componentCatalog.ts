const groups = [
  { id: "forms", label: "Forms", items: [
    { id: "checkbox", label: "Checkbox" },
    { id: "text", label: "Text field" },
    { id: "segments", label: "Segmented control" },
    { id: "picker", label: "Picker" },
    { id: "info", label: "Help tooltip" },
    { id: "stepper", label: "Stepper" },
    { id: "row", label: "Form row" },
    { id: "group", label: "Form group" },
  ] },
  { id: "navigation", label: "Navigation", items: [
    { id: "search", label: "Search field" },
    { id: "sidebar", label: "Sidebar list" },
    { id: "button", label: "Toolbar button" },
    { id: "lights", label: "Window controls" },
    { id: "stack", label: "Window stack" },
  ] },
  { id: "overlays", label: "Overlays", items: [
    { id: "menu", label: "Action menu" },
    { id: "popover", label: "Interactive popover" },
    { id: "sheet", label: "Sheet" },
    { id: "alert", label: "Alert" },
  ] },
  { id: "collections", label: "Collections", items: [
    { id: "tabs", label: "Tab strip" },
    { id: "sources", label: "Source list" },
    { id: "progress", label: "Progress" },
    { id: "detail", label: "Detail pane" },
  ] },
];

export const examples = groups.flatMap(group => group.items.map(item => ({ ...item, group: group.label })));

export function currentExample(id = "checkbox") {
  return examples.find(item => item.id === id)!;
}

export function filterExamples(search: string) {
  const query = search.trim().toLowerCase();
  return groups.map(group => group.label.toLowerCase().includes(query) ? group : {
    ...group, items: group.items.filter(item => item.label.toLowerCase().includes(query)),
  });
}
