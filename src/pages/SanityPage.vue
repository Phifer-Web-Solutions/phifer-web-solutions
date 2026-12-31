<script setup>
// Any page created in Sanity (e.g. /nonprofit-websites): its URL slug is the
// page's slug field. Prerendered at build; unknown slugs show the 404 page.
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useSanity } from '@/composables/useSanity';
import { sectionMap, pageQuery } from '@/composables/useSections';
import { useRevealObserver } from '@/composables/useRevealObserver';
import NotFound from './NotFound.vue';

const route = useRoute();
const { data: page, loading } = useSanity(pageQuery(`/${route.params.slug}`));
const missing = computed(() => !loading.value && !page.value);
useRevealObserver(page);
</script>

<template>
  <NotFound v-if="missing" />
  <main v-else class="page page--sanity">
    <template v-for="section in (page?.sections || [])" :key="section._key">
      <component :is="sectionMap[section._type]" v-if="sectionMap[section._type]" :section="section" />
    </template>
  </main>
</template>
