<script lang="ts">
  import type { Snippet } from "svelte";
  import { setupThemeSpace } from "@themespace/svelte";
  import { themeScript } from "@themespace/svelte/core";
  import "@themespace/svelte/styles.css";

  const { children }: { children: Snippet } = $props();
  const theme = setupThemeSpace();
</script>

<svelte:head>
  {@html `<script>${themeScript()}</script>`}
</svelte:head>

<main style="background: var(--background); color: var(--foreground)">
  <a href="/">Settings</a> <a href="/notes">Notes</a>
  <output data-appearance>{theme.appearance}</output>
  {@render children()}
</main>
