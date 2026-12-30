<script setup lang="ts">
import { IonButton, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/vue";
import { AppearancePanel, useThemeSpace } from "@themespace/vue";

const { appearance } = useThemeSpace();
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Settings, <span data-appearance>{{ appearance }}</span></ion-title>
        <!-- Ionic keeps the page someone came from, unless they go to a "root". -->
        <ion-button slot="end" router-link="/notes" router-direction="root">Notes</ion-button>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <AppearancePanel />
    </ion-content>
  </ion-page>
</template>
