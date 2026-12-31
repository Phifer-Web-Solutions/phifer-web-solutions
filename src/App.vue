<script setup lang="ts">
import { RouterView } from 'vue-router';
import SiteLayout from '@/components/layout/SiteLayout.vue';
</script>

<template>
  <SiteLayout>
    <!-- Keyed by path so moving between two pages of the same kind (project to
         project, service page to service page) loads the new page's content -->
    <RouterView v-slot="{ Component, route }">
      <component :is="Component" :key="route.path" />
    </RouterView>
  </SiteLayout>
</template>
