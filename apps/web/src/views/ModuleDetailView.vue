<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import type { TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import MaterialViewer from '@/components/MaterialViewer.vue'

const route = useRoute()
const router = useRouter()
const module = ref<TrainingModule | null>(null)
const error = ref('')
const message = ref('')
const loading = ref(true)
const busy = ref(false)
const loadedMaterialIds = ref<Set<string>>(new Set())

const materialDone = computed(() => Boolean(module.value?.enrollment?.materialDone))
const allMaterialsLoaded = computed(() => {
  const mats = module.value?.materials ?? []
  if (!mats.length) return false
  return mats.every((m) => loadedMaterialIds.value.has(m.id))
})
const canMarkComplete = computed(
  () => !busy.value && !materialDone.value && allMaterialsLoaded.value,
)
const canQuiz = computed(() => {
  if (!module.value) return false
  if (!materialDone.value) return false
  if (module.value.bestAttempt?.status === 'PASSED') return false
  return (module.value.attemptCount ?? 0) < module.value.maxAttempts
})

watch(
  () => module.value?.materials?.map((m) => m.id).join(','),
  () => {
    loadedMaterialIds.value = new Set()
  },
)

function onMaterialLoaded(id: string) {
  const next = new Set(loadedMaterialIds.value)
  next.add(id)
  loadedMaterialIds.value = next
}

async function load() {
  error.value = ''
  loading.value = true
  try {
    module.value = await api(`/api/modules/${route.params.id}`)
    await api(`/api/modules/${route.params.id}/enroll`, { method: 'POST' })
    module.value = await api(`/api/modules/${route.params.id}`)
  } catch {
    error.value = 'Module not found.'
  } finally {
    loading.value = false
  }
}

async function markComplete() {
  if (!canMarkComplete.value) return
  busy.value = true
  message.value = ''
  try {
    await api(`/api/modules/${route.params.id}/complete-material`, { method: 'POST' })
    await load()
    message.value = 'Material marked complete. You can take the quiz.'
  } catch (e) {
    message.value = e instanceof ApiError ? e.message : 'Failed'
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8">
    <p v-if="error" class="text-nexa-error">{{ error }}</p>
    <AppPageLoading v-else-if="loading" />
    <template v-else-if="module">
      <h1 class="font-nexa-display text-3xl text-nexa-navy">{{ module.title }}</h1>
      <p class="mt-2 text-nexa-secondary">{{ module.description }}</p>
      <p class="mt-2 text-sm text-nexa-secondary">
        Pass mark {{ module.passMark }}% · Max {{ module.maxAttempts }} attempts ·
        Questions {{ module.questionCount ?? 0 }}
      </p>

      <section class="mt-8">
        <h2 class="mb-4 font-nexa-display text-xl">Training material</h2>
        <div v-if="module.materials?.length" class="space-y-6">
          <MaterialViewer
            v-for="mat in module.materials"
            :key="mat.id"
            :material="mat"
            @loaded="onMaterialLoaded(mat.id)"
          />
        </div>
        <p v-else class="text-nexa-secondary">No materials uploaded yet.</p>
      </section>

      <div class="mt-6 flex flex-wrap gap-3">
        <AppButton :disabled="!canMarkComplete" :loading="busy" @click="markComplete">
          {{ materialDone ? 'Material completed' : 'Mark material complete' }}
        </AppButton>
        <AppButton
          variant="secondary"
          :disabled="!canQuiz"
          @click="router.push(`/modules/${module.id}/quiz`)"
        >
          Take quiz
        </AppButton>
        <AppButton
          v-if="(module.attemptCount ?? 0) > 0"
          variant="ghost"
          @click="router.push(`/modules/${module.id}/attempts`)"
        >
          Attempt history
        </AppButton>
      </div>
      <p
        v-if="!materialDone && module.materials?.length && !allMaterialsLoaded"
        class="mt-3 text-sm text-nexa-secondary"
      >
        Open/load all materials before marking complete.
      </p>
      <p v-if="message" class="mt-3 text-sm text-nexa-teal">{{ message }}</p>
      <p v-if="module.bestAttempt?.status === 'PASSED'" class="mt-3 text-sm text-nexa-success">
        You already passed this module ({{ module.bestAttempt.percent }}%).
      </p>
    </template>
  </div>
</template>
