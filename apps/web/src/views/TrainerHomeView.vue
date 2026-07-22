<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import type { TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

const modules = ref<TrainingModule[]>([])
const form = reactive({ title: '', description: '', passMark: 80, maxAttempts: 3 })
const error = ref('')
const loading = ref(true)
const creating = ref(false)

async function load() {
  loading.value = true
  try {
    modules.value = await api('/api/modules')
  } finally {
    loading.value = false
  }
}

async function createModule() {
  error.value = ''
  creating.value = true
  try {
    const m = await api<TrainingModule>('/api/modules', {
      method: 'POST',
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        passMark: Number(form.passMark),
        maxAttempts: Number(form.maxAttempts),
      }),
    })
    form.title = ''
    form.description = ''
    await load()
    window.location.href = `/trainer/modules/${m.id}`
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Create failed'
  } finally {
    creating.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Trainer workspace</h1>
    <p class="mt-2 mb-8 text-nexa-secondary">Upload modules, build quizzes, publish, review results.</p>

    <form
      class="mb-10 grid gap-4 rounded-nexa-lg border border-nexa-border bg-white p-6 shadow-nexa-card md:grid-cols-2"
      @submit.prevent="createModule"
    >
      <h2 class="font-nexa-display text-xl md:col-span-2">New module</h2>
      <AppField label="Title">
        <AppInput v-model="form.title" required />
      </AppField>
      <AppField label="Pass mark %">
        <AppInput v-model="form.passMark" type="number" required />
      </AppField>
      <AppField label="Max attempts">
        <AppInput v-model="form.maxAttempts" type="number" required />
      </AppField>
      <AppField label="Description" class="md:col-span-2">
        <textarea
          v-model="form.description"
          class="w-full rounded-nexa-sm border border-nexa-border px-4 py-3"
          rows="3"
        />
      </AppField>
      <p v-if="error" class="text-sm text-nexa-error md:col-span-2">{{ error }}</p>
      <div class="md:col-span-2">
        <AppButton type="submit" :loading="creating">Create module</AppButton>
      </div>
    </form>

    <AppPageLoading v-if="loading" />
    <div v-else class="space-y-3">
      <article
        v-for="m in modules"
        :key="m.id"
        class="flex flex-wrap items-center justify-between gap-3 rounded-nexa-md border border-nexa-border bg-white px-4 py-4"
      >
        <div>
          <h3 class="font-medium">{{ m.title }}</h3>
          <p class="text-sm text-nexa-secondary">
            {{ m.status }} · pass {{ m.passMark }}% · {{ m._count?.questions ?? 0 }} questions ·
            {{ m._count?.enrollments ?? 0 }} enrolled
          </p>
        </div>
        <RouterLink :to="`/trainer/modules/${m.id}`">
          <AppButton variant="secondary">Edit</AppButton>
        </RouterLink>
      </article>
    </div>
  </div>
</template>
