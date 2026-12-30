// Turbo swaps the page's body instead of loading the next page whole, so the theme editor stays open.
import "/turbo.js";
import { createThemeSpace } from "/themespace/index.js";
import "/themespace/element.js";

const { store } = createThemeSpace();
const show = () => (document.querySelector("[data-appearance]").textContent = store.appearance());
store.subscribe(show);
// Every page brings its own body.
document.addEventListener("turbo:render", show);
show();
