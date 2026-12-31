import { IonicVue } from "@ionic/vue";
import { createRouter, createWebHistory } from "@ionic/vue-router";
import "@ionic/vue/css/core.css";
import "@ionic/vue/css/normalize.css";
import "@ionic/vue/css/structure.css";
import "@ionic/vue/css/typography.css";
import { createApp } from "vue";
import { themeSpacePlugin } from "@themespace/vue";
import "@themespace/vue/styles.css";
import App from "./App.vue";
import "./colors.css";
import Notes from "./Notes.vue";
import Settings from "./Settings.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: Settings },
    { path: "/notes", component: Notes },
  ],
});
const app = createApp(App).use(IonicVue).use(router).use(themeSpacePlugin());
router.isReady().then(() => app.mount("#app"));
