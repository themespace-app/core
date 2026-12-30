<!-- @component A settings page for themes. The layout around it needs `setupThemeSpace()`. -->
<script lang="ts">
  import { onDestroy } from "svelte";
  import type { MountedPanel, PanelProps } from "../web/index.js";
  import { getShared } from "./space.svelte.js";

  const props: PanelProps = $props();
  const { space } = getShared();
  let box: HTMLElement;
  let panel: MountedPanel | undefined;

  $effect(() => {
    const now = { ...props };
    if (panel) panel.update(now);
    else panel = space.panel(box, now);
  });
  onDestroy(() => panel?.destroy());
</script>

<div class="tsp-host" bind:this={box}></div>
