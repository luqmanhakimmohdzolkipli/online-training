<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { fetchFileAccess } from '@/lib/api'
import type { Material } from '@/types'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

const props = defineProps<{ material: Material }>()
const emit = defineEmits<{ loaded: []; error: [] }>()

const url = ref('')
const objectUrl = ref(false)
const error = ref('')
const loading = ref(false)

function revokeIfNeeded() {
  if (objectUrl.value && url.value) URL.revokeObjectURL(url.value)
  objectUrl.value = false
  url.value = ''
}

async function load() {
  loading.value = true
  error.value = ''
  revokeIfNeeded()
  try {
    const access = await fetchFileAccess(props.material.filePath)
    if (access.kind === 'url') {
      url.value = access.url
    } else {
      url.value = URL.createObjectURL(access.blob)
      objectUrl.value = true
    }
    emit('loaded')
  } catch {
    error.value = 'Could not load file.'
    emit('error')
  } finally {
    loading.value = false
  }
}

watch(() => props.material.filePath, load, { immediate: true })
onBeforeUnmount(revokeIfNeeded)

const isPdf = () => {
  const name = props.material.fileName.toLowerCase()
  return props.material.mimeType.includes('pdf') || name.endsWith('.pdf')
}

const isPpt = () => {
  const name = props.material.fileName.toLowerCase()
  return name.endsWith('.ppt') || name.endsWith('.pptx') || props.material.mimeType.includes('presentation')
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between gap-3">
      <p class="text-sm text-nexa-secondary">{{ material.fileName }}</p>
      <a
        v-if="url"
        :href="url"
        :download="material.fileName"
        class="text-sm font-medium text-nexa-teal hover:underline"
      >
        Download
      </a>
    </div>
    <AppPageLoading v-if="loading" message="Loading material…" compact />
    <p v-else-if="error" class="text-sm text-nexa-error">{{ error }}</p>
    <iframe
      v-else-if="url && isPdf()"
      :src="url"
      class="h-[70vh] w-full rounded-nexa-md border border-nexa-border bg-white"
      title="Training PDF"
    />
    <div
      v-else-if="url && isPpt()"
      class="rounded-nexa-md border border-nexa-border bg-nexa-surface p-6"
    >
      <p class="mb-3 text-nexa-navy">
        PowerPoint opens best after download. Browser cannot reliably render every PPTX slide deck inline.
      </p>
      <a :href="url" :download="material.fileName" class="font-semibold text-nexa-teal hover:underline">
        Download PowerPoint
      </a>
    </div>
    <p v-else class="text-sm text-nexa-secondary">Unsupported file type.</p>
  </div>
</template>
