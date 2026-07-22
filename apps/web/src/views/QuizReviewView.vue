<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

type BreakdownItem = {
  prompt: string
  correct: boolean
  explanation: string
  pointsEarned: number
  points: number
  type: string
  submitted: unknown
}

const route = useRoute()
const router = useRouter()
const items = ref<BreakdownItem[]>([])
const title = ref('')
const error = ref('')
const loading = ref(true)

function formatAnswer(value: unknown) {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

onMounted(async () => {
  try {
    const data = await api<{
      module: { title: string }
      breakdown: BreakdownItem[]
    }>(`/api/quiz/${route.params.id}/attempts/${route.params.attemptId}`)
    title.value = data.module.title
    items.value = data.breakdown
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not load review'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <p v-if="error" class="text-nexa-error">{{ error }}</p>
    <AppPageLoading v-else-if="loading" />
    <template v-else>
      <p class="text-sm text-nexa-secondary">{{ title }}</p>
      <h1 class="mt-1 font-nexa-display text-3xl text-nexa-navy">Review answers</h1>

      <ul class="mt-6 space-y-3">
        <li
          v-for="(b, i) in items"
          :key="i"
          class="rounded-nexa-md border border-nexa-border bg-white p-4"
        >
          <p class="font-medium">{{ b.prompt }}</p>
          <p class="mt-1 text-sm" :class="b.correct ? 'text-nexa-success' : 'text-nexa-error'">
            {{ b.correct ? 'Correct' : 'Incorrect' }} · {{ b.pointsEarned }}/{{ b.points }}
          </p>
          <p class="mt-1 text-sm text-nexa-secondary">Your answer: {{ formatAnswer(b.submitted) }}</p>
          <p v-if="b.explanation" class="mt-1 text-sm text-nexa-secondary">{{ b.explanation }}</p>
        </li>
      </ul>

      <div class="mt-6 flex flex-wrap gap-3">
        <AppButton @click="router.push(`/modules/${route.params.id}/quiz/results/${route.params.attemptId}`)">
          Back to result
        </AppButton>
        <AppButton variant="secondary" @click="router.push(`/modules/${route.params.id}`)">
          Module
        </AppButton>
      </div>
    </template>
  </div>
</template>
