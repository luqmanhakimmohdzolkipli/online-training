<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import type { Question, TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import QuestionEditorForm from '@/components/QuestionEditorForm.vue'
import TrainerModuleNav from '@/components/TrainerModuleNav.vue'

const route = useRoute()
const router = useRouter()
const module = ref<TrainingModule | null>(null)
const message = ref('')
const error = ref('')
const loading = ref(true)
const saving = ref(false)

const question = computed(() =>
  module.value?.questions?.find((q) => q.id === route.params.qid) ?? null,
)

async function load() {
  loading.value = true
  try {
    module.value = await api(`/api/modules/${route.params.id}`)
  } catch {
    error.value = 'Could not load module.'
  } finally {
    loading.value = false
  }
}

async function save(payload: {
  type: Question['type']
  prompt: string
  options: unknown
  answer: unknown
  points: number
  explanation: string
}) {
  error.value = ''
  saving.value = true
  try {
    await api(`/api/modules/${route.params.id}/questions/${route.params.qid}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    message.value = 'Question saved.'
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Save failed'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-8">
    <AppPageLoading v-if="loading" />
    <template v-else-if="question && module">
      <TrainerModuleNav :title="module.title" :status="module.status" />
      <section class="rounded-nexa-lg border border-nexa-border bg-white p-6">
        <h2 class="mb-4 font-nexa-display text-xl">Edit question</h2>
        <QuestionEditorForm :initial="question" submit-label="Save changes" :submitting="saving" @submit="save" />
        <div class="mt-4">
          <AppButton variant="ghost" @click="router.push(`/trainer/modules/${module.id}/questions`)">
            Back to questions
          </AppButton>
        </div>
      </section>
      <p v-if="message" class="mt-3 text-sm text-nexa-success">{{ message }}</p>
      <p v-if="error" class="mt-3 text-sm text-nexa-error">{{ error }}</p>
    </template>
    <p v-else-if="!loading && module && !question" class="text-nexa-error">Question not found.</p>
    <p v-else-if="error" class="text-nexa-error">{{ error }}</p>
  </div>
</template>
