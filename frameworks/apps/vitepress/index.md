---
layout: page
---

<script setup>
import { AppearancePanel, useThemeSpace } from "@themespace/vue";

const { appearance } = useThemeSpace();
</script>

<output data-appearance>{{ appearance }}</output>

<AppearancePanel />
