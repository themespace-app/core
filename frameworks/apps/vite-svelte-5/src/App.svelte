<script lang="ts">
  import { AppearancePanel, setupThemeSpace } from "@themespace/svelte";

  const theme = setupThemeSpace();
  let page = $state("Settings");
</script>

<main style="background: var(--background); color: var(--foreground)">
  {#each ["Settings", "Notes"] as name}
    <button onclick={() => (page = name)}>{name}</button>
  {/each}
  <output data-appearance>{theme.appearance}</output>
  {#if page === "Settings"}
    <AppearancePanel signIn="window" />
  {:else}
    <p>Trains leave at 9:12.</p>
  {/if}
</main>
