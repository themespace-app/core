/** A small app, bundled once for each version of Vue: `server` draws it, `client` takes it over. */
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import { AppearancePanel, currentThemeSpace, themeSpacePlugin, useThemeSpace } from "../dist/index.js";

const page = ref("Settings"),
  sliders = ref<boolean | undefined>(undefined);
/** What the app read while it was being set up. */
const early: string[] = [];
const Root = defineComponent(() => {
  const { settings, appearance } = useThemeSpace();
  early.push(appearance.value);
  return () => [
    h("output", { class: appearance.value }, `${appearance.value} ${settings.value.mode}`),
    page.value === "Settings" ? h(AppearancePanel, { sliders: sliders.value, class: "mine" }) : h("p", "Notes"),
  ];
});

export const server = () => renderToString(createSSRApp(Root).use(themeSpacePlugin()));
export function client(drawn: boolean) {
  const app = (drawn ? createSSRApp : createApp)(Root).use(themeSpacePlugin());
  app.mount("#app");
  return { app, page, sliders, early, nextTick, currentThemeSpace };
}
Object.assign(globalThis, { client });
