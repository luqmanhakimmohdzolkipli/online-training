<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

type AttemptRow = {
  id: string
  status: string
  percent: number
  score: number
  maxScore: number
  submittedAt: string
}

const route = useRoute()
const attempts = ref<AttemptRow[]>([])
const error = ref('')
const loading = ref(true)

onMounted(async () => {
  try {
    attempts.value = await api(`/api/quiz/${route.params.id}/history`)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not load history'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Attempt history</h1>
    <p class="mt-2 text-nexa-secondary">Past quiz submissions for this module.</p>

    <AppPageLoading v-if="loading" class="mt-6" />
    <p v-else-if="error" class="mt-6 text-nexa-error">{{ error }}</p>
    <div v-else class="mt-6 overflow-x-auto rounded-nexa-lg border border-nexa-border bg-white">
      <table class="min-w-full text-left text-sm">
        <thead class="border-b border-nexa-border bg-nexa-surface">
          <tr>
            <th class="px-4 py-3">Submitted</th>
            <th class="px-4 py-3">Score</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in attempts" :key="a.id" class="border-b border-nexa-border">
            <td class="px-4 py-3">{{ new Date(a.submittedAt).toLocaleString() }}</td>
            <td class="px-4 py-3">{{ a.percent }}% ({{ a.score }}/{{ a.maxScore }})</td>
            <td class="px-4 py-3">{{ a.status }}</td>
            <td class="px-4 py-3">
              <RouterLink
                :to="`/modules/${route.params.id}/quiz/results/${a.id}`"
                class="text-nexa-teal hover:underline"
              >
                Result
              </RouterLink>
              ·
              <RouterLink
                :to="`/modules/${route.params.id}/quiz/review/${a.id}`"
                class="text-nexa-teal hover:underline"
              >
                Review
              </RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="attempts.length === 0" class="p-4 text-nexa-secondary">No attempts yet.</p>
    </div>

    <p class="mt-6">
      <RouterLink :to="`/modules/${route.params.id}`" class="text-sm font-medium text-nexa-teal hover:underline">
        Back to module
      </RouterLink>
    </p>
  </div>
</template>
