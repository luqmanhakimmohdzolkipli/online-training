<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import type { TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

const modules = ref<TrainingModule[]>([])
const error = ref('')
const loading = ref(true)

onMounted(async () => {
  try {
    modules.value = await api('/api/modules')
  } catch {
    error.value = 'Could not load modules.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <h1 class="mb-2 font-nexa-display text-3xl text-nexa-navy">Training modules</h1>
    <p class="mb-8 text-nexa-secondary">Pick a module, finish the material, then take the quiz.</p>
    <AppPageLoading v-if="loading" />
    <p v-else-if="error" class="text-nexa-error">{{ error }}</p>
    <div v-else class="grid gap-4 md:grid-cols-2">
      <article
        v-for="m in modules"
        :key="m.id"
        class="rounded-nexa-lg border border-nexa-border bg-white p-5 shadow-nexa-card"
      >
        <h2 class="font-nexa-display text-xl text-nexa-navy">{{ m.title }}</h2>
        <p class="mt-2 text-sm text-nexa-secondary">{{ m.description || 'No description' }}</p>
        <dl class="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt class="text-nexa-secondary">Pass mark</dt>
            <dd class="font-medium">{{ m.passMark }}%</dd>
          </div>
          <div>
            <dt class="text-nexa-secondary">Attempts</dt>
            <dd class="font-medium">{{ m.attemptCount ?? 0 }} / {{ m.maxAttempts }}</dd>
          </div>
          <div>
            <dt class="text-nexa-secondary">Material</dt>
            <dd class="font-medium">{{ m.enrollment?.materialDone ? 'Done' : 'Not done' }}</dd>
          </div>
          <div>
            <dt class="text-nexa-secondary">Best score</dt>
            <dd class="font-medium">
              {{ m.bestAttempt ? `${m.bestAttempt.percent}% (${m.bestAttempt.status})` : '—' }}
            </dd>
          </div>
        </dl>
        <div class="mt-5">
          <RouterLink :to="`/modules/${m.id}`">
            <AppButton>Open module</AppButton>
          </RouterLink>
        </div>
      </article>
      <p v-if="modules.length === 0" class="text-nexa-secondary">No published modules yet.</p>
    </div>
  </div>
</template>
