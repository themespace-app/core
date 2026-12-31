import Alpine from "alpinejs";
import { createThemeSpace } from "@themespace/web";
import "@themespace/web/element";
import "@themespace/web/styles.css";

const { store } = createThemeSpace();
Alpine.store("theme", { appearance: store.appearance() });
store.subscribe(() => (Alpine.store("theme").appearance = store.appearance()));
Alpine.start();
