import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "@themespace/react";

const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;

/** One island on every page, kept as people move between them, so the editor stays open. */
export default function App({ page }: { page: string }) {
  return (
    <ThemeSpaceProvider>
      <Appearance />
      {page === "settings" && <AppearancePanel />}
    </ThemeSpaceProvider>
  );
}
