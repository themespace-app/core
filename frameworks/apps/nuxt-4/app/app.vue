<script setup lang="ts">
import { useThemeSpace } from "@themespace/vue";

const { appearance } = useThemeSpace();
</script>

<template>
  <main style="background: var(--background); color: var(--foreground)">
    <NuxtLink to="/">Settings</NuxtLink> <NuxtLink to="/notes">Notes</NuxtLink>
    <output data-appearance>{{ appearance }}</output>
    <NuxtPage />
  </main>
</template>
