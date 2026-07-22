<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import TrainerModuleNav from '@/components/TrainerModuleNav.vue'

type Gradebook = {
  module: { id: string; title: string; status: string; passMark: number; maxAttempts: number }
  learners: {
    user: { id: string; name: string; workId: string; department: string }
    materialDone: boolean
    attemptCount: number
    bestAttempt: { id: string; percent: number; status: string; submittedAt: string } | null
    latestAttempt: { id: string; percent: number; status: string; submittedAt: string } | null
  }[]
}

const route = useRoute()
const data = ref<Gradebook | null>(null)
const error = ref('')
const loading = ref(true)

onMounted(async () => {
  try {
    data.value = await api(`/api/modules/${route.params.id}/gradebook`)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not load gradebook'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <p v-if="error" class="text-nexa-error">{{ error }}</p>
    <AppPageLoading v-else-if="loading" />
    <template v-else-if="data">
      <TrainerModuleNav :title="data.module.title" :status="data.module.status" />

      <p class="mb-4 text-sm text-nexa-secondary">
        Pass mark {{ data.module.passMark }}% · Max {{ data.module.maxAttempts }} attempts ·
        {{ data.learners.length }} enrolled
      </p>

      <div class="overflow-x-auto rounded-nexa-lg border border-nexa-border bg-white">
        <table class="min-w-full text-left text-sm">
          <thead class="border-b border-nexa-border bg-nexa-surface">
            <tr>
              <th class="px-4 py-3">Learner</th>
              <th class="px-4 py-3">Department</th>
              <th class="px-4 py-3">Material</th>
              <th class="px-4 py-3">Attempts</th>
              <th class="px-4 py-3">Best</th>
              <th class="px-4 py-3">Latest</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in data.learners" :key="row.user.id" class="border-b border-nexa-border">
              <td class="px-4 py-3">
                <p class="font-medium">{{ row.user.name }}</p>
                <p class="text-nexa-secondary">{{ row.user.workId }}</p>
              </td>
              <td class="px-4 py-3">{{ row.user.department }}</td>
              <td class="px-4 py-3">{{ row.materialDone ? 'Done' : 'Not done' }}</td>
              <td class="px-4 py-3">{{ row.attemptCount }} / {{ data.module.maxAttempts }}</td>
              <td class="px-4 py-3">
                <template v-if="row.bestAttempt">
                  {{ row.bestAttempt.percent }}% {{ row.bestAttempt.status }}
                  <RouterLink
                    :to="`/modules/${data.module.id}/quiz/results/${row.bestAttempt.id}`"
                    class="ml-1 text-nexa-teal hover:underline"
                  >
                    view
                  </RouterLink>
                </template>
                <span v-else>—</span>
              </td>
              <td class="px-4 py-3">
                <template v-if="row.latestAttempt">
                  {{ row.latestAttempt.percent }}%
                </template>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="data.learners.length === 0" class="p-4 text-nexa-secondary">No enrollments yet.</p>
      </div>
    </template>
  </div>
</template>
