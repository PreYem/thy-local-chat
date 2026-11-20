import ReactDOM from "react-dom";
import { App } from "./App";

const rootElement = document.getElementById("app-root");
if (rootElement !== null) {
  ReactDOM.render(<App />, rootElement);
}
