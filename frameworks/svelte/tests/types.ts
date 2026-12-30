/** Only checked, never run. */
import type { ComponentProps } from "svelte";
import { AppearancePanel, setupThemeSpace, useThemeSpace } from "@themespace/svelte";
import { createCatalog, pick } from "@themespace/svelte/core";

setupThemeSpace({ catalog: createCatalog([pick("nord")]), storageKey: null });
export const props: ComponentProps<typeof AppearancePanel>[] = [
  { online: true, appName: "Notebook", openPage: (address) => address.trim() },
  // @ts-expect-error It's a name.
  { appName: 5 },
];
export const read = () => {
  const theme = useThemeSpace();
  theme.setSettings({ ...theme.settings, mode: theme.appearance });
  // @ts-expect-error It only changes through `setSettings`.
  theme.appearance = "dark";
};
