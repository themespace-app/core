/** Only checked, never run. */
import { h } from "vue";
import { AppearancePanel, themeSpacePlugin, useThemeSpace } from "../dist/index.js";
import { createCatalog, pick } from "../dist/core.js";

themeSpacePlugin({ catalog: createCatalog([pick("nord")]), storageKey: null });
h(AppearancePanel, { online: true, signIn: "code", openPage: (address) => address.trim() });
// @ts-expect-error There's no such way to sign in.
h(AppearancePanel, { signIn: "email" });
export const read = () => {
  const { appearance, settings, setSettings } = useThemeSpace();
  setSettings({ ...settings.value, mode: appearance.value });
  // @ts-expect-error It only changes through `setSettings`.
  appearance.value = "dark";
};
