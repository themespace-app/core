/** Only checked, never run. */
import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "../dist/index.js";
import { createCatalog, pick } from "../dist/core.js";

export const App = () => (
  <ThemeSpaceProvider catalog={createCatalog([pick("nord")])} storageKey={null}>
    <AppearancePanel online appName="Notebook" openPage={(address) => address.trim()} />
    {/* @ts-expect-error It's a name. */}
    <AppearancePanel appName={5} />
  </ThemeSpaceProvider>
);
export const read = () => {
  const { appearance, settings, setSettings } = useThemeSpace();
  setSettings({ ...settings(), mode: appearance() });
};
