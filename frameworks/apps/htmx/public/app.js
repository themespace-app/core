import { createThemeSpace } from "/themespace/index.js";
import "/themespace/element.js";

const { store } = createThemeSpace();
const show = () => (document.querySelector("[data-appearance]").textContent = store.appearance());
store.subscribe(show);
// Every page brings its own body.
htmx.onLoad(show);
show();
