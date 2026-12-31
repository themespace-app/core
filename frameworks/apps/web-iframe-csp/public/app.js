import { createThemeSpace } from "/themespace/index.js";
import "/themespace/element.js";

const { store } = createThemeSpace();
const [settings, notes] = document.querySelectorAll("button"),
  main = document.querySelector("main"),
  panel = main.firstElementChild;
const show = () => (document.querySelector("output").textContent = store.appearance());
store.subscribe(show);
show();
notes.onclick = () => main.replaceChildren("Trains leave at 9:12.");
settings.onclick = () => main.replaceChildren(panel);
