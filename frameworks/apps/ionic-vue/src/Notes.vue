<script setup lang="ts">
import { IonButton, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/vue";
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Notes</ion-title>
        <ion-button slot="end" router-link="/" router-direction="root">Settings</ion-button>
      </ion-toolbar>
    </ion-header>
    <ion-content>Trains leave at 9:12.</ion-content>
  </ion-page>
</template>
