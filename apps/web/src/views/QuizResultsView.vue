<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

type AttemptResult = {
  attempt: {
    id: string
    status: string
    score: number
    maxScore: number
    percent: number
    submittedAt: string
  }
  module: { id: string; title: string; passMark: number; maxAttempts: number }
  passed: boolean
  passMark: number
  breakdown: { prompt: string; correct: boolean; pointsEarned: number; points: number }[]
}

const route = useRoute()
const router = useRouter()
const data = ref<AttemptResult | null>(null)
const error = ref('')
const historyCount = ref(0)
const loading = ref(true)

onMounted(async () => {
  try {
    data.value = await api(`/api/quiz/${route.params.id}/attempts/${route.params.attemptId}`)
    const history = await api<{ id: string }[]>(`/api/quiz/${route.params.id}/history`)
    historyCount.value = history.length
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not load results'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <p v-if="error" class="text-nexa-error">{{ error }}</p>
    <AppPageLoading v-else-if="loading" />
    <template v-else-if="data">
      <p class="text-sm text-nexa-secondary">{{ data.module.title }}</p>
      <h1 class="mt-1 font-nexa-display text-3xl text-nexa-navy">Quiz result</h1>

      <div
        class="mt-6 rounded-nexa-lg border p-6"
        :class="data.passed ? 'border-nexa-success bg-nexa-surface' : 'border-nexa-error bg-white'"
      >
        <p class="font-nexa-display text-2xl">
          {{ data.passed ? 'Passed' : 'Failed' }}
        </p>
        <p class="mt-2 text-nexa-secondary">
          Score {{ data.attempt.percent }}% · Pass mark {{ data.passMark }}% ·
          {{ data.attempt.score }}/{{ data.attempt.maxScore }} points
        </p>
      </div>

      <p class="mt-6 text-sm text-nexa-secondary">
        {{ data.breakdown.filter((b) => b.correct).length }} of {{ data.breakdown.length }} correct
      </p>

      <div class="mt-6 flex flex-wrap gap-3">
        <AppButton @click="router.push(`/modules/${data.module.id}/quiz/review/${data.attempt.id}`)">
          Review answers
        </AppButton>
        <AppButton
          v-if="!data.passed && historyCount < data.module.maxAttempts"
          variant="secondary"
          @click="router.push(`/modules/${data.module.id}/quiz`)"
        >
          Retry quiz
        </AppButton>
        <AppButton variant="ghost" @click="router.push(`/modules/${data.module.id}/attempts`)">
          Attempt history
        </AppButton>
        <RouterLink :to="`/modules/${data.module.id}`" class="text-sm font-medium text-nexa-teal hover:underline self-center">
          Back to module
        </RouterLink>
      </div>
    </template>
  </div>
</template>
