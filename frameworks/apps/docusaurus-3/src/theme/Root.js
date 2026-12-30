import React from "react";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import "@themespace/react/styles.css";

const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;

export default function Root({ children }) {
  return (
    <ThemeSpaceProvider>
      <Appearance />
      {children}
    </ThemeSpaceProvider>
  );
}
