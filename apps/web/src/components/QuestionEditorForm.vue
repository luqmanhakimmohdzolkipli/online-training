<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { Question, QuestionType } from '@/types'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps<{
  initial?: Question | null
  submitLabel?: string
  submitting?: boolean
}>()

const emit = defineEmits<{
  submit: [payload: {
    type: QuestionType
    prompt: string
    options: unknown
    answer: unknown
    points: number
    explanation: string
  }]
}>()

const form = reactive({
  type: 'SINGLE_CHOICE' as QuestionType,
  prompt: '',
  optionsText: '',
  answerText: '',
  points: 1,
  explanation: '',
  matchPairs: [{ left: '', right: '' }] as { left: string; right: string }[],
})

function loadFrom(q: Question | null | undefined) {
  if (!q) return
  form.type = q.type
  form.prompt = q.prompt
  form.points = q.points
  form.explanation = q.explanation ?? ''
  if (q.type === 'MATCHING') {
    const opts = Array.isArray(q.options) ? q.options : []
    const ans = (q.answer && typeof q.answer === 'object' ? q.answer : {}) as Record<string, string>
    form.matchPairs = opts.map((row) => {
      const r = row as { left?: string; rights?: string[] }
      return { left: r.left ?? '', right: ans[r.left ?? ''] ?? r.rights?.[0] ?? '' }
    })
    if (!form.matchPairs.length) form.matchPairs = [{ left: '', right: '' }]
    form.optionsText = ''
    form.answerText = ''
  } else if (q.type === 'TRUE_FALSE') {
    form.optionsText = ''
    form.answerText = String(q.answer)
  } else if (q.type === 'MULTI_CHOICE' || q.type === 'ORDERING') {
    form.optionsText = Array.isArray(q.options) ? (q.options as string[]).join('\n') : ''
    form.answerText = Array.isArray(q.answer) ? (q.answer as string[]).join('\n') : String(q.answer ?? '')
  } else if (q.type === 'SINGLE_CHOICE' || q.type === 'SCENARIO') {
    form.optionsText = Array.isArray(q.options) ? (q.options as string[]).join('\n') : ''
    form.answerText = String(q.answer ?? '')
  } else if (q.type === 'SHORT_ANSWER') {
    form.optionsText = ''
    form.answerText = Array.isArray(q.answer) ? (q.answer as string[]).join('\n') : String(q.answer ?? '')
  } else {
    form.optionsText = ''
    form.answerText = String(q.answer ?? '')
  }
}

watch(() => props.initial, (q) => loadFrom(q), { immediate: true })

const typeHelp = computed(() => {
  switch (form.type) {
    case 'SINGLE_CHOICE':
    case 'SCENARIO':
      return 'Options: one per line. Answer: exact option text.'
    case 'MULTI_CHOICE':
      return 'Options: one per line. Answer: correct options, one per line.'
    case 'TRUE_FALSE':
      return 'Answer: true or false.'
    case 'SHORT_ANSWER':
      return 'Answer: one accepted text per line (case-insensitive).'
    case 'ORDERING':
      return 'Options: items one per line (display order). Answer: correct order, one per line.'
    case 'MATCHING':
      return 'Add left/right pairs. Right value is the correct match.'
    default:
      return ''
  }
})

function addPair() {
  form.matchPairs.push({ left: '', right: '' })
}

function removePair(i: number) {
  form.matchPairs.splice(i, 1)
  if (!form.matchPairs.length) form.matchPairs.push({ left: '', right: '' })
}

function buildPayload() {
  const type = form.type
  let options: unknown = []
  let answer: unknown = form.answerText.trim()

  if (type === 'TRUE_FALSE') {
    options = [true, false]
    answer = form.answerText.trim().toLowerCase() === 'true'
  } else if (type === 'MATCHING') {
    const pairs = form.matchPairs.filter((p) => p.left.trim() && p.right.trim())
    options = pairs.map((p) => ({
      left: p.left.trim(),
      rights: form.matchPairs.map((x) => x.right.trim()).filter(Boolean),
    }))
    answer = Object.fromEntries(pairs.map((p) => [p.left.trim(), p.right.trim()]))
  } else if (type === 'MULTI_CHOICE' || type === 'ORDERING') {
    options = form.optionsText.split('\n').map((s) => s.trim()).filter(Boolean)
    answer = form.answerText.split('\n').map((s) => s.trim()).filter(Boolean)
  } else if (type === 'SINGLE_CHOICE' || type === 'SCENARIO') {
    options = form.optionsText.split('\n').map((s) => s.trim()).filter(Boolean)
    answer = form.answerText.trim()
  } else if (type === 'SHORT_ANSWER') {
    options = []
    const lines = form.answerText.split('\n').map((s) => s.trim()).filter(Boolean)
    answer = lines.length > 1 ? lines : (lines[0] ?? '')
  }

  return {
    type,
    prompt: form.prompt,
    options,
    answer,
    points: Number(form.points),
    explanation: form.explanation,
  }
}

function onSubmit() {
  emit('submit', buildPayload())
}

function reset() {
  form.prompt = ''
  form.optionsText = ''
  form.answerText = ''
  form.explanation = ''
  form.points = 1
  form.matchPairs = [{ left: '', right: '' }]
}

defineExpose({ reset, loadFrom })
</script>

<template>
  <form class="space-y-4" @submit.prevent="onSubmit">
    <AppField label="Type">
      <select v-model="form.type" class="w-full rounded-nexa-sm border border-nexa-border px-4 py-3">
        <option value="SINGLE_CHOICE">Single choice</option>
        <option value="MULTI_CHOICE">Multi choice</option>
        <option value="TRUE_FALSE">True / False</option>
        <option value="SHORT_ANSWER">Short answer</option>
        <option value="ORDERING">Ordering</option>
        <option value="MATCHING">Matching</option>
        <option value="SCENARIO">Scenario</option>
      </select>
    </AppField>
    <p class="text-sm text-nexa-secondary">{{ typeHelp }}</p>
    <AppField label="Prompt"><AppInput v-model="form.prompt" required /></AppField>

    <template v-if="form.type === 'MATCHING'">
      <div class="space-y-3">
        <div
          v-for="(pair, i) in form.matchPairs"
          :key="i"
          class="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <AppField label="Left">
            <AppInput v-model="pair.left" required />
          </AppField>
          <AppField label="Right (correct)">
            <AppInput v-model="pair.right" required />
          </AppField>
          <div class="flex items-end">
            <AppButton type="button" variant="ghost" @click="removePair(i)">Remove</AppButton>
          </div>
        </div>
        <AppButton type="button" variant="secondary" @click="addPair">Add pair</AppButton>
      </div>
    </template>
    <template v-else-if="form.type !== 'TRUE_FALSE' && form.type !== 'SHORT_ANSWER'">
      <AppField label="Options">
        <textarea v-model="form.optionsText" class="w-full rounded-nexa-sm border border-nexa-border px-4 py-3" rows="4" />
      </AppField>
    </template>

    <AppField v-if="form.type !== 'MATCHING'" label="Answer">
      <textarea
        v-model="form.answerText"
        class="w-full rounded-nexa-sm border border-nexa-border px-4 py-3"
        rows="3"
        required
      />
    </AppField>

    <div class="grid gap-4 sm:grid-cols-2">
      <AppField label="Points"><AppInput v-model="form.points" type="number" /></AppField>
      <AppField label="Explanation"><AppInput v-model="form.explanation" /></AppField>
    </div>
    <AppButton type="submit" :loading="submitting">{{ submitLabel ?? 'Save question' }}</AppButton>
  </form>
</template>
