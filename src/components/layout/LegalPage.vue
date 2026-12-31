<script setup>
import { useSanity } from '@/composables/useSanity';
import { PortableText } from '@portabletext/vue';

const props = defineProps({
  slug: { type: String, required: true },
  fallbackTitle: { type: String, default: '' },
});

const { data: page, loading } = useSanity(
  `*[_type == "legalPage" && slug.current == $slug][0]{ title, lastUpdated, body }`,
  { slug: props.slug },
);
</script>

<template>
  <main class="page px-6 py-16">
    <div v-if="loading" class="text-center py-24">
      <p class="text-[var(--color-text-secondary)] text-sm">Loading...</p>
    </div>

    <template v-else-if="page">
      <h1>{{ page.title }}</h1>
      <div class="legal-content">
        <p v-if="page.lastUpdated" class="mb-6"><strong>Last updated:</strong> {{ new Date(page.lastUpdated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) }}</p>
        <PortableText v-if="page.body" :value="page.body" />
      </div>
    </template>

    <template v-else>
      <h1>{{ fallbackTitle }}</h1>
      <div class="legal-content">
        <p class="text-[var(--color-text-secondary)]">This page has not been set up yet. Please add content in the CMS.</p>
      </div>
    </template>
  </main>
</template>
