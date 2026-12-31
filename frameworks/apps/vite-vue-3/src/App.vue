<script setup lang="ts">
import { ref } from "vue";
import { AppearancePanel, useThemeSpace } from "@themespace/vue";

const page = ref("Settings");
const { appearance } = useThemeSpace();
</script>

<template>
  <main style="background: var(--background); color: var(--foreground)">
    <button v-for="name in ['Settings', 'Notes']" :key="name" @click="page = name">{{ name }}</button>
    <output data-appearance>{{ appearance }}</output>
    <AppearancePanel v-if="page === 'Settings'" sign-in="window" />
    <p v-else>Trains leave at 9:12.</p>
  </main>
</template>
