<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import type { Question, TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import QuestionEditorForm from '@/components/QuestionEditorForm.vue'
import TrainerModuleNav from '@/components/TrainerModuleNav.vue'

const route = useRoute()
const module = ref<TrainingModule | null>(null)
const formRef = ref<InstanceType<typeof QuestionEditorForm> | null>(null)
const message = ref('')
const error = ref('')
const loading = ref(true)
const adding = ref(false)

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

async function addQuestion(payload: {
  type: Question['type']
  prompt: string
  options: unknown
  answer: unknown
  points: number
  explanation: string
}) {
  error.value = ''
  adding.value = true
  try {
    await api(`/api/modules/${route.params.id}/questions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    formRef.value?.reset()
    message.value = 'Question added.'
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not add question'
  } finally {
    adding.value = false
  }
}

async function removeQuestion(q: Question) {
  await api(`/api/modules/${route.params.id}/questions/${q.id}`, { method: 'DELETE' })
  await load()
}

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-8">
    <AppPageLoading v-if="loading" />
    <template v-else-if="module">
      <TrainerModuleNav :title="module.title" :status="module.status" />

      <section class="rounded-nexa-lg border border-nexa-border bg-white p-6">
        <h2 class="font-nexa-display text-xl">Questions</h2>
        <ul class="mt-3 space-y-3">
          <li v-for="q in module.questions" :key="q.id" class="rounded-nexa-sm border border-nexa-border p-3 text-sm">
            <div class="flex flex-wrap justify-between gap-3">
              <div>
                <p class="font-medium">{{ q.prompt }}</p>
                <p class="text-nexa-secondary">{{ q.type }} · {{ q.points }} pt</p>
              </div>
              <div class="flex gap-2">
                <RouterLink :to="`/trainer/modules/${module.id}/questions/${q.id}`">
                  <AppButton variant="secondary">Edit</AppButton>
                </RouterLink>
                <AppButton variant="danger" @click="removeQuestion(q)">Delete</AppButton>
              </div>
            </div>
          </li>
          <li v-if="!module.questions?.length" class="text-nexa-secondary">No questions yet.</li>
        </ul>

        <div class="mt-6 border-t border-nexa-border pt-6">
          <h3 class="mb-4 font-medium">Add question</h3>
          <QuestionEditorForm ref="formRef" submit-label="Add question" :submitting="adding" @submit="addQuestion" />
        </div>
      </section>
      <p v-if="message" class="mt-3 text-sm text-nexa-success">{{ message }}</p>
      <p v-if="error" class="mt-3 text-sm text-nexa-error">{{ error }}</p>
    </template>
    <p v-else-if="error" class="text-nexa-error">{{ error }}</p>
  </div>
</template>
