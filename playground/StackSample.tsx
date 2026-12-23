import { useWindowStack } from "@duoupdater/glass/desktop";

const documents = ["Agenda", "Notes", "Outline"] as const;

export function StackSample() {
  const stack = useWindowStack<typeof documents[number]>("Agenda");
  const top = stack.active;
  return <div className="stack-sample">
    <div className="sample-windows">
      {documents.map((name, index) => stack.states.get(name) === "open" &&
        <button type="button" key={name} aria-label={"Activate " + name}
          aria-pressed={top === name} onClick={() => stack.show(name)}
          style={{ zIndex: documents.length - stack.order.indexOf(name), left: index * 14 + "%", top: index * 25 }}>
          <strong>{name}</strong><span /><span /><span />
        </button>)}
    </div>
    <div className="sample-launchers">
      {documents.map(name => <button key={name} type="button" className="dg-button"
        onClick={() => stack.show(name)}>{name}{stack.states.get(name) === "minimized" && " ↑"}</button>)}
    </div>
    <div className="sample-launchers">
      <button type="button" className="dg-button" disabled={stack.order.length < 2} onClick={() => stack.cycle()}>Cycle</button>
      <button type="button" className="dg-button" disabled={!top} onClick={() => top && stack.dismiss(top, "minimized")}>Minimize</button>
      <button type="button" className="dg-button" disabled={!top} onClick={() => top && stack.dismiss(top)}>Close</button>
    </div>
    <output>{top ? "Front · " + top : "All windows hidden"}</output>
  </div>;
}
