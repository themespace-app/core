import { themeSpacePlugin } from "@themespace/vue";
import "@themespace/vue/styles.css";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import "./colors.css";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(themeSpacePlugin());
  },
} satisfies Theme;
