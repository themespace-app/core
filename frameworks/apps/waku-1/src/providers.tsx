"use client";
import type { ReactNode } from "react";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";

export const Providers = ({ children }: { children: ReactNode }) => <ThemeSpaceProvider>{children}</ThemeSpaceProvider>;
export const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;
