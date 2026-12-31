<script lang="ts">
  import { AppearancePanel, setupThemeSpace } from "@themespace/svelte";
  import Says from "./Says.svelte";
  import { app } from "./state.svelte.js";

  setupThemeSpace();
</script>

<Says />
{#if app.page === "Settings"}<AppearancePanel sliders={app.sliders} />{:else}<p>Notes</p>{/if}
