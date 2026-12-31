import { onCleanup, type Component } from "solid-js";
import { follow, useShared } from "./space.jsx";
import type { MountedPanel, PanelProps } from "./web/index.js";

/** A settings page for themes. Put it inside `ThemeSpaceProvider`. */
export const AppearancePanel: Component<PanelProps> = (props) => {
  const { space } = useShared();
  let box!: HTMLDivElement, panel: MountedPanel | undefined;
  follow(
    (): PanelProps => ({ ...props }),
    (now) => {
      if (panel) panel.update(now);
      else panel = space.panel(box, now);
    },
  );
  onCleanup(() => panel?.destroy());
  return <div ref={box} class="tsp-host" />;
};
