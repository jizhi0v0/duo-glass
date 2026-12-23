import { hydrateRoot } from "react-dom/client";
import "@duoupdater/glass/window.css";
import "@duoupdater/glass/desktop.css";
import "@duoupdater/glass/navigation.css";
import "@duoupdater/glass/collections.css";
import { App } from "./App.js";

hydrateRoot(document.getElementById("root")!, <App />);
