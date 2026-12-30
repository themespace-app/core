import { themeScript } from "@themespace/vue/core";
import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Notebook",
  // The panel chooses between light and dark.
  appearance: false,
  head: [["script", {}, themeScript()]],
  themeConfig: {
    nav: [
      { text: "Settings", link: "/" },
      { text: "Notes", link: "/notes" },
    ],
  },
});
