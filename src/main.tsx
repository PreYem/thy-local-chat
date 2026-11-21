import "./index.css";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "./lib/theme";
import { App } from "./App";

const rootElement = document.getElementById("app-root");
if (rootElement !== null) {
  createRoot(rootElement).render(<ThemeProvider children={() => <App />} />);
}
