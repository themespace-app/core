import { themeScript } from "@themespace/react/core";

export default {
  title: "Notebook",
  url: "https://notebook.example",
  baseUrl: "/",
  headTags: [{ tagName: "script", attributes: {}, innerHTML: themeScript() }],
  presets: [["classic", { docs: false, blog: false }]],
  themeConfig: {
    // The panel chooses light or dark.
    colorMode: { disableSwitch: true },
    navbar: {
      items: [
        { to: "/", label: "Settings" },
        { to: "/notes", label: "Notes" },
      ],
    },
  },
};
