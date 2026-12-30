/** Only checked, never run. */
import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "../dist/index.js";
import { createCatalog, pick } from "../dist/core.js";

export const App = () => (
  <ThemeSpaceProvider catalog={createCatalog([pick("nord")])} storageKey={null}>
    <AppearancePanel online signIn="code" openPage={(address) => address.trim()} />
    {/* @ts-expect-error There's no such way to sign in. */}
    <AppearancePanel signIn="email" />
  </ThemeSpaceProvider>
);
export const read = () => {
  const { appearance, settings, setSettings } = useThemeSpace();
  setSettings({ ...settings(), mode: appearance() });
};
