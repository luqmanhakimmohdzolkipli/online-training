<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

defineProps<{
  title: string
  status?: string
}>()

const route = useRoute()
const id = route.params.id as string

const links = [
  { names: ['trainer-module'], label: 'Settings', path: `/trainer/modules/${id}` },
  { names: ['trainer-materials'], label: 'Materials', path: `/trainer/modules/${id}/materials` },
  { names: ['trainer-questions', 'trainer-question-edit'], label: 'Questions', path: `/trainer/modules/${id}/questions` },
  { names: ['trainer-gradebook'], label: 'Gradebook', path: `/trainer/modules/${id}/gradebook` },
]

function active(names: string[]) {
  return names.includes(String(route.name ?? ''))
}
</script>

<template>
  <div class="mb-8">
    <p class="text-sm text-nexa-secondary">
      <RouterLink to="/trainer" class="text-nexa-teal hover:underline">Trainer</RouterLink>
      · Module
    </p>
    <h1 class="mt-1 font-nexa-display text-3xl text-nexa-navy">{{ title }}</h1>
    <p v-if="status" class="mt-1 text-sm text-nexa-secondary">Status: {{ status }}</p>
    <nav class="mt-4 flex flex-wrap gap-2">
      <RouterLink
        v-for="link in links"
        :key="link.label"
        :to="link.path"
        class="rounded-nexa-sm border px-3 py-2 text-sm font-medium"
        :class="
          active(link.names)
            ? 'border-nexa-teal bg-nexa-surface text-nexa-teal'
            : 'border-nexa-border bg-white text-nexa-navy hover:bg-nexa-surface'
        "
      >
        {{ link.label }}
      </RouterLink>
    </nav>
  </div>
</template>
