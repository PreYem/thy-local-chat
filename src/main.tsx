import "./index.css";
import ReactDOM from "react-dom";
import { ThemeProvider } from "./lib/theme";
import { App } from "./App";

const rootElement = document.getElementById("app-root");
if (rootElement !== null) {
  ReactDOM.render(<ThemeProvider children={() => <App />} />, rootElement);
}
