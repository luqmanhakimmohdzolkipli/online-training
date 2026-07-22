<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import type { Question } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import QuizForm from '@/components/QuizForm.vue'

const route = useRoute()
const router = useRouter()
const quizForm = ref<InstanceType<typeof QuizForm> | null>(null)
const questions = ref<Question[]>([])
const attemptId = ref('')
const passMark = ref(80)
const attemptNumber = ref(1)
const error = ref('')
const loading = ref(true)
const submitting = ref(false)

onMounted(async () => {
  try {
    const data = await api<{
      attemptId: string
      passMark: number
      attemptNumber: number
      questions: Question[]
    }>(`/api/quiz/${route.params.id}/start`)
    attemptId.value = data.attemptId
    passMark.value = data.passMark
    attemptNumber.value = data.attemptNumber
    questions.value = data.questions
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Cannot start quiz'
  } finally {
    loading.value = false
  }
})

async function submit() {
  if (!quizForm.value) return
  submitting.value = true
  error.value = ''
  try {
    const data = await api<{ attempt: { id: string } }>(`/api/quiz/${route.params.id}/submit`, {
      method: 'POST',
      body: JSON.stringify({
        attemptId: attemptId.value,
        answers: { ...quizForm.value.answers },
      }),
    })
    await router.replace(`/modules/${route.params.id}/quiz/results/${data.attempt.id}`)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Submit failed'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Quiz</h1>
    <AppPageLoading v-if="loading" class="mt-4" message="Preparing questions…" />
    <p v-else-if="error" class="mt-4 text-nexa-error">{{ error }}</p>

    <template v-else-if="questions.length">
      <p class="mt-2 mb-6 text-sm text-nexa-secondary">
        Attempt {{ attemptNumber }} · Pass mark {{ passMark }}%
      </p>
      <QuizForm ref="quizForm" :questions="questions" />
      <div class="mt-6">
        <AppButton :loading="submitting" :disabled="!quizForm?.ready" @click="submit">
          Submit quiz
        </AppButton>
      </div>
    </template>
  </div>
</template>
