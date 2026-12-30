/** The demo's panel from `@themespace/web`, drawn as a framework's wrapper would. */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createThemeSpace, currentThemeSpace, type MountedPanel, type PanelProps } from "@themespace/web";

createThemeSpace();
export const ThemeSpaceProvider = ({ children }: { children: ReactNode }) => children;
export function AppearancePanel(props: PanelProps) {
  const box = useRef<HTMLDivElement>(null),
    panel = useRef<MountedPanel>(undefined);
  useLayoutEffect(() => {
    panel.current = currentThemeSpace().panel(box.current!, props);
    return () => panel.current?.destroy();
  }, []);
  useEffect(() => panel.current?.update(props));
  return <div className="tsp-host" ref={box} />;
}
