<script lang="ts">
  import { onMount } from "svelte";
  import { useThemeSpace } from "@themespace/svelte";
  import { app } from "./state.svelte.js";

  const theme = useThemeSpace();
  onMount(() => void app.mounted.push(theme.appearance));
</script>

<!-- Svelte doesn't correct an address that differs from the server's. -->
<img src="data:,{theme.appearance}" alt="" />
<output>{theme.appearance} {theme.settings.mode}</output>
