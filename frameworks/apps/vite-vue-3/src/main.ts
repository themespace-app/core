import { createApp } from "vue";
import { themeSpacePlugin } from "@themespace/vue";
import "@themespace/vue/styles.css";
import App from "./App.vue";

createApp(App).use(themeSpacePlugin()).mount("#app");
