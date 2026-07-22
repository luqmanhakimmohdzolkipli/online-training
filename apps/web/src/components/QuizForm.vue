<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { Question } from '@/types'
import AppInput from '@/components/ui/AppInput.vue'

const props = defineProps<{
  questions: Question[]
}>()

const answers = reactive<Record<string, unknown>>({})

watch(
  () => props.questions,
  (list) => {
    for (const q of list) {
      if (answers[q.id] !== undefined) continue
      if (q.type === 'ORDERING') answers[q.id] = [...(q.options as string[])]
      else if (q.type === 'MATCHING') answers[q.id] = {}
      else if (q.type === 'MULTI_CHOICE') answers[q.id] = []
      else if (q.type === 'TRUE_FALSE') answers[q.id] = undefined
      else answers[q.id] = ''
    }
  },
  { immediate: true },
)

const ready = computed(() =>
  props.questions.every((q) => {
    const a = answers[q.id]
    if (a === undefined || a === null || a === '') return false
    if (Array.isArray(a) && a.length === 0) return false
    if (q.type === 'MATCHING') {
      const rows = q.options as { left: string }[]
      const map = a as Record<string, string>
      return rows.every((r) => Boolean(map[r.left]))
    }
    return true
  }),
)

defineExpose({ answers, ready })

function toggleMulti(qid: string, option: string) {
  const current = Array.isArray(answers[qid]) ? [...(answers[qid] as string[])] : []
  const idx = current.indexOf(option)
  if (idx >= 0) current.splice(idx, 1)
  else current.push(option)
  answers[qid] = current
}

function moveOrder(qid: string, from: number, to: number) {
  const list = [...(answers[qid] as string[])]
  const [item] = list.splice(from, 1)
  list.splice(to, 0, item)
  answers[qid] = list
}
</script>

<template>
  <div class="space-y-6">
    <article
      v-for="(q, index) in questions"
      :key="q.id"
      class="rounded-nexa-md border border-nexa-border bg-white p-5 shadow-nexa-card"
    >
      <p class="mb-1 text-xs font-medium uppercase tracking-wide text-nexa-secondary">
        Q{{ index + 1 }} · {{ q.type.replaceAll('_', ' ') }} · {{ q.points }} pt
      </p>
      <h3 class="mb-4 font-nexa-display text-lg text-nexa-navy">{{ q.prompt }}</h3>

      <div v-if="q.type === 'SINGLE_CHOICE' || q.type === 'SCENARIO'" class="space-y-2">
        <label
          v-for="opt in q.options as string[]"
          :key="String(opt)"
          class="flex cursor-pointer items-center gap-3 rounded-nexa-sm border border-nexa-border px-3 py-2 hover:bg-nexa-surface"
        >
          <input v-model="answers[q.id]" type="radio" :value="opt" class="accent-nexa-teal" />
          <span>{{ opt }}</span>
        </label>
      </div>

      <div v-else-if="q.type === 'TRUE_FALSE'" class="flex gap-3">
        <label class="flex items-center gap-2 rounded-nexa-sm border border-nexa-border px-4 py-2">
          <input v-model="answers[q.id]" type="radio" :value="true" class="accent-nexa-teal" />
          True
        </label>
        <label class="flex items-center gap-2 rounded-nexa-sm border border-nexa-border px-4 py-2">
          <input v-model="answers[q.id]" type="radio" :value="false" class="accent-nexa-teal" />
          False
        </label>
      </div>

      <div v-else-if="q.type === 'MULTI_CHOICE'" class="space-y-2">
        <label
          v-for="opt in q.options as string[]"
          :key="opt"
          class="flex cursor-pointer items-center gap-3 rounded-nexa-sm border border-nexa-border px-3 py-2 hover:bg-nexa-surface"
        >
          <input
            type="checkbox"
            class="accent-nexa-teal"
            :checked="Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(opt)"
            @change="toggleMulti(q.id, opt)"
          />
          <span>{{ opt }}</span>
        </label>
      </div>

      <div v-else-if="q.type === 'SHORT_ANSWER'">
        <AppInput
          :model-value="String(answers[q.id] ?? '')"
          placeholder="Type your answer"
          @update:model-value="answers[q.id] = $event"
        />
      </div>

      <div v-else-if="q.type === 'ORDERING'" class="space-y-2">
        <div
          v-for="(item, i) in (answers[q.id] as string[])"
          :key="item + '-' + i"
          class="flex items-center justify-between gap-3 rounded-nexa-sm border border-nexa-border px-3 py-2"
        >
          <span>{{ item }}</span>
          <div class="flex gap-2">
            <button
              type="button"
              class="text-sm text-nexa-teal disabled:text-nexa-disabled-text"
              :disabled="i === 0"
              @click="moveOrder(q.id, i, i - 1)"
            >
              Up
            </button>
            <button
              type="button"
              class="text-sm text-nexa-teal disabled:text-nexa-disabled-text"
              :disabled="i === (answers[q.id] as string[]).length - 1"
              @click="moveOrder(q.id, i, i + 1)"
            >
              Down
            </button>
          </div>
        </div>
      </div>

      <div v-else-if="q.type === 'MATCHING'" class="space-y-3">
        <div
          v-for="row in q.options as { left: string; rights: string[] }[]"
          :key="row.left"
          class="grid gap-2 sm:grid-cols-2"
        >
          <p class="flex items-center font-medium">{{ row.left }}</p>
          <select
            class="rounded-nexa-sm border border-nexa-border bg-white px-3 py-2"
            :value="(answers[q.id] as Record<string, string>)[row.left] ?? ''"
            @change="(answers[q.id] as Record<string, string>)[row.left] = ($event.target as HTMLSelectElement).value"
          >
            <option value="" disabled>Select…</option>
            <option v-for="r in row.rights" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>
      </div>
    </article>
  </div>
</template>
