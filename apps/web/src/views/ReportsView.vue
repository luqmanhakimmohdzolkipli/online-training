<script setup lang="ts">
import { ref } from 'vue'
import { getToken } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'

const error = ref('')
const busy = ref('')

async function download(path: string, filename: string) {
  const res = await fetch(path, {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'Download failed')
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

async function exportProgress() {
  error.value = ''
  busy.value = 'progress'
  try {
    await download('/api/reports/progress.csv', 'training-progress.csv')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Export failed'
  } finally {
    busy.value = ''
  }
}

async function exportAttempts() {
  error.value = ''
  busy.value = 'attempts'
  try {
    await download('/api/reports/attempts.csv', 'quiz-attempts.csv')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Export failed'
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Reports</h1>
    <p class="mt-2 mb-8 text-nexa-secondary">
      Export CSV for internal skills tracking. Includes learner progress and quiz attempts for your modules.
    </p>

    <div class="space-y-4">
      <div class="rounded-nexa-lg border border-nexa-border bg-white p-5">
        <h2 class="font-nexa-display text-xl">Progress by learner</h2>
        <p class="mt-1 text-sm text-nexa-secondary">
          One row per enrollment: material done, attempt count, best/latest scores.
        </p>
        <AppButton class="mt-4" :loading="busy === 'progress'" @click="exportProgress">
          Download progress CSV
        </AppButton>
      </div>

      <div class="rounded-nexa-lg border border-nexa-border bg-white p-5">
        <h2 class="font-nexa-display text-xl">Quiz attempts</h2>
        <p class="mt-1 text-sm text-nexa-secondary">Every submitted attempt with score and timestamp.</p>
        <AppButton class="mt-4" :loading="busy === 'attempts'" @click="exportAttempts">
          Download attempts CSV
        </AppButton>
      </div>
    </div>
    <p v-if="error" class="mt-4 text-sm text-nexa-error">{{ error }}</p>
  </div>
</template>
