<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/lib/api'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

const auth = useAuthStore()
const router = useRouter()

type EmployeeDash = {
  summary: { enrolled: number; passed: number; failed: number; inProgress: number }
  modules: {
    status: string
    materialDone: boolean
    attemptCount: number
    module: { id: string; title: string; passMark: number; maxAttempts: number }
    bestAttempt: { percent: number; status: string } | null
  }[]
}

const employee = ref<EmployeeDash | null>(null)
const error = ref('')
const loading = ref(true)

onMounted(async () => {
  if (auth.isTrainer) {
    await router.replace('/trainer/analytics')
    return
  }
  try {
    employee.value = await api('/api/dashboard/employee')
  } catch {
    error.value = 'Could not load dashboard.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Dashboard</h1>
    <p class="mt-2 text-nexa-secondary">Review your training progress.</p>
    <p v-if="error" class="mt-4 text-nexa-error">{{ error }}</p>
    <AppPageLoading v-else-if="loading" class="mt-8" />

    <template v-else-if="employee">
      <div class="mt-8 grid gap-4 sm:grid-cols-4">
        <div v-for="(val, key) in employee.summary" :key="key" class="rounded-nexa-md bg-nexa-surface p-4">
          <p class="text-sm capitalize text-nexa-secondary">{{ key }}</p>
          <p class="font-nexa-display text-2xl">{{ val }}</p>
        </div>
      </div>
      <div class="mt-8 overflow-x-auto rounded-nexa-lg border border-nexa-border bg-white">
        <table class="min-w-full text-left text-sm">
          <thead class="border-b border-nexa-border bg-nexa-surface">
            <tr>
              <th class="px-4 py-3">Module</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Best score</th>
              <th class="px-4 py-3">Attempts</th>
              <th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in employee.modules" :key="row.module.id" class="border-b border-nexa-border">
              <td class="px-4 py-3 font-medium">{{ row.module.title }}</td>
              <td class="px-4 py-3">{{ row.status }}</td>
              <td class="px-4 py-3">{{ row.bestAttempt ? `${row.bestAttempt.percent}%` : '—' }}</td>
              <td class="px-4 py-3">{{ row.attemptCount }} / {{ row.module.maxAttempts }}</td>
              <td class="px-4 py-3">
                <RouterLink :to="`/modules/${row.module.id}`" class="text-nexa-teal hover:underline">Open</RouterLink>
                <template v-if="row.attemptCount > 0">
                  ·
                  <RouterLink :to="`/modules/${row.module.id}/attempts`" class="text-nexa-teal hover:underline">
                    History
                  </RouterLink>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="employee.modules.length === 0" class="p-4 text-nexa-secondary">
          No enrollments yet.
          <RouterLink to="/modules" class="text-nexa-teal hover:underline">Browse modules</RouterLink>
        </p>
      </div>
    </template>
  </div>
</template>
