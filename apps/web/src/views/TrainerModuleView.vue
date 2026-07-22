<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import type { TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import TrainerModuleNav from '@/components/TrainerModuleNav.vue'

const route = useRoute()
const module = ref<TrainingModule | null>(null)
const message = ref('')
const error = ref('')
const loading = ref(true)
const saving = ref(false)
const updatingStatus = ref(false)

const meta = reactive({
  title: '',
  description: '',
  passMark: 80,
  maxAttempts: 3,
})

async function load() {
  loading.value = true
  try {
    module.value = await api(`/api/modules/${route.params.id}`)
    if (!module.value) return
    meta.title = module.value.title
    meta.description = module.value.description
    meta.passMark = module.value.passMark
    meta.maxAttempts = module.value.maxAttempts
  } catch {
    error.value = 'Could not load module.'
  } finally {
    loading.value = false
  }
}

async function saveMeta() {
  error.value = ''
  saving.value = true
  try {
    await api(`/api/modules/${route.params.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: meta.title,
        description: meta.description,
        passMark: Number(meta.passMark),
        maxAttempts: Number(meta.maxAttempts),
      }),
    })
    message.value = 'Module details saved.'
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Save failed'
  } finally {
    saving.value = false
  }
}

async function setStatus(status: 'DRAFT' | 'PUBLISHED') {
  error.value = ''
  message.value = ''
  updatingStatus.value = true
  try {
    await api(`/api/modules/${route.params.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    message.value = status === 'PUBLISHED' ? 'Module published.' : 'Module set to draft.'
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Status update failed'
  } finally {
    updatingStatus.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-8">
    <AppPageLoading v-if="loading" />
    <template v-else-if="module">
      <TrainerModuleNav :title="module.title" :status="module.status" />

      <form class="space-y-4 rounded-nexa-lg border border-nexa-border bg-white p-6" @submit.prevent="saveMeta">
        <AppField label="Title"><AppInput v-model="meta.title" required /></AppField>
        <AppField label="Description">
          <textarea v-model="meta.description" class="w-full rounded-nexa-sm border border-nexa-border px-4 py-3" rows="3" />
        </AppField>
        <div class="grid gap-4 sm:grid-cols-2">
          <AppField label="Pass mark %"><AppInput v-model="meta.passMark" type="number" /></AppField>
          <AppField label="Max attempts"><AppInput v-model="meta.maxAttempts" type="number" /></AppField>
        </div>
        <AppButton type="submit" :loading="saving">Save details</AppButton>
      </form>

      <div class="mt-8 flex flex-wrap gap-3">
        <AppButton :loading="updatingStatus" @click="setStatus('PUBLISHED')">Publish</AppButton>
        <AppButton variant="secondary" :loading="updatingStatus" @click="setStatus('DRAFT')">Unpublish</AppButton>
      </div>
      <p class="mt-2 text-sm text-nexa-secondary">
        Publish needs ≥1 material and ≥1 question.
        Now: {{ module.materials?.length ?? 0 }} materials,
        {{ module.questions?.length ?? module.questionCount ?? 0 }} questions.
      </p>
      <p v-if="message" class="mt-3 text-sm text-nexa-success">{{ message }}</p>
      <p v-if="error" class="mt-3 text-sm text-nexa-error">{{ error }}</p>
    </template>
    <p v-else-if="error" class="text-nexa-error">{{ error }}</p>
  </div>
</template>
