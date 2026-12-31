"use client";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import { createCatalog, themespace, tinted } from "@themespace/react/core";

const catalog = createCatalog([themespace, tinted]);
export function Providers({ children }: { children: React.ReactNode }) {
  return <ThemeSpaceProvider catalog={catalog}>{children}</ThemeSpaceProvider>;
}
export const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;
