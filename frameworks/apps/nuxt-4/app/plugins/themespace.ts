import { themeSpacePlugin } from "@themespace/vue";

export default defineNuxtPlugin(({ vueApp }) => {
  vueApp.use(themeSpacePlugin());
});
