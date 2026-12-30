import { openUrl } from "@tauri-apps/plugin-opener";
import { createThemeSpace } from "@themespace/web";
import "@themespace/web/element";
import "@themespace/web/styles.css";
import "./app.css";

const { store } = createThemeSpace();
const [settings, notes] = document.querySelectorAll("button"),
  main = document.querySelector("main"),
  panel = document.querySelector("themespace-panel");
panel.openPage = openUrl;
const show = () => (document.querySelector("output").textContent = store.appearance());
store.subscribe(show);
show();
notes.onclick = () => main.replaceChildren("Trains leave at 9:12.");
settings.onclick = () => main.replaceChildren(panel);
