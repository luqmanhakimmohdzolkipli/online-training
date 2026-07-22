<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

type TrainerDash = {
  summary: { modules: number; published: number; totalEnrollments: number; avgPassRate: number }
  modules: {
    id: string
    title: string
    status: string
    enrollmentCount: number
    learnersPassed: number
    learnersAttempted: number
    passRate: number
    avgPercent: number
    recentAttempts: {
      percent: number
      status: string
      submittedAt: string
      user: { name: string; workId: string; department: string }
    }[]
  }[]
}

const trainer = ref<TrainerDash | null>(null)
const error = ref('')
const loading = ref(true)

onMounted(async () => {
  try {
    trainer.value = await api('/api/dashboard/trainer')
  } catch {
    error.value = 'Could not load analytics.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Trainer analytics</h1>
    <p class="mt-2 text-nexa-secondary">Module enrollments, pass rates, recent attempts.</p>
    <p v-if="error" class="mt-4 text-nexa-error">{{ error }}</p>
    <AppPageLoading v-else-if="loading" class="mt-8" />

    <template v-else-if="trainer">
      <div class="mt-8 grid gap-4 sm:grid-cols-4">
        <div class="rounded-nexa-md bg-nexa-surface p-4">
          <p class="text-sm text-nexa-secondary">Modules</p>
          <p class="font-nexa-display text-2xl">{{ trainer.summary.modules }}</p>
        </div>
        <div class="rounded-nexa-md bg-nexa-surface p-4">
          <p class="text-sm text-nexa-secondary">Published</p>
          <p class="font-nexa-display text-2xl">{{ trainer.summary.published }}</p>
        </div>
        <div class="rounded-nexa-md bg-nexa-surface p-4">
          <p class="text-sm text-nexa-secondary">Enrollments</p>
          <p class="font-nexa-display text-2xl">{{ trainer.summary.totalEnrollments }}</p>
        </div>
        <div class="rounded-nexa-md bg-nexa-surface p-4">
          <p class="text-sm text-nexa-secondary">Avg pass rate</p>
          <p class="font-nexa-display text-2xl">{{ trainer.summary.avgPassRate }}%</p>
        </div>
      </div>

      <div class="mt-8 space-y-6">
        <article
          v-for="m in trainer.modules"
          :key="m.id"
          class="rounded-nexa-lg border border-nexa-border bg-white p-5 shadow-nexa-card"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="font-nexa-display text-xl">{{ m.title }}</h2>
              <p class="text-sm text-nexa-secondary">
                {{ m.status }} · {{ m.enrollmentCount }} enrolled · pass rate {{ m.passRate }}% · avg
                {{ m.avgPercent }}%
              </p>
            </div>
            <div class="flex gap-3 text-sm font-medium">
              <RouterLink :to="`/trainer/modules/${m.id}`" class="text-nexa-teal hover:underline">
                Settings
              </RouterLink>
              <RouterLink :to="`/trainer/modules/${m.id}/gradebook`" class="text-nexa-teal hover:underline">
                Gradebook
              </RouterLink>
            </div>
          </div>
          <ul class="mt-4 space-y-2 text-sm">
            <li v-for="a in m.recentAttempts" :key="a.user.workId + a.submittedAt">
              <span class="font-medium">{{ a.user.name }}</span>
              ({{ a.user.workId }}, {{ a.user.department }}) —
              {{ a.percent }}% {{ a.status }}
            </li>
            <li v-if="m.recentAttempts.length === 0" class="text-nexa-secondary">No quiz attempts yet.</li>
          </ul>
        </article>
      </div>
    </template>
  </div>
</template>
