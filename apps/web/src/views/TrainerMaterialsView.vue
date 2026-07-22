<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError, fetchHealth, getToken } from '@/lib/api'
import type { Material, TrainingModule } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import TrainerModuleNav from '@/components/TrainerModuleNav.vue'

const route = useRoute()
const module = ref<TrainingModule | null>(null)
const file = ref<File | null>(null)
const message = ref('')
const error = ref('')
const loading = ref(true)
const uploading = ref(false)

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

async function uploadLocal(selected: File) {
  const body = new FormData()
  body.append('file', selected)
  const res = await fetch(`/api/modules/${route.params.id}/materials`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body,
  })
  const data = await res.json()
  if (!res.ok) throw new ApiError(res.status, data)
}

async function uploadR2(selected: File) {
  const presign = await api<{ key: string; uploadUrl: string; headers: Record<string, string> }>(
    `/api/modules/${route.params.id}/materials/presign`,
    {
      method: 'POST',
      body: JSON.stringify({
        fileName: selected.name,
        mimeType: selected.type || 'application/octet-stream',
        fileSize: selected.size,
      }),
    },
  )

  const put = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: presign.headers,
    body: selected,
  })
  if (!put.ok) throw new Error(`Direct upload failed (${put.status})`)

  await api(`/api/modules/${route.params.id}/materials/complete`, {
    method: 'POST',
    body: JSON.stringify({
      key: presign.key,
      fileName: selected.name,
      mimeType: selected.type || 'application/octet-stream',
      fileSize: selected.size,
    }),
  })
}

async function upload() {
  if (!file.value) return
  error.value = ''
  message.value = ''
  uploading.value = true
  try {
    const health = await fetchHealth()
    if (health.storage === 'r2') await uploadR2(file.value)
    else await uploadLocal(file.value)
    message.value = 'File uploaded.'
    file.value = null
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Upload failed'
  } finally {
    uploading.value = false
  }
}

async function remove(m: Material) {
  error.value = ''
  try {
    await api(`/api/modules/${route.params.id}/materials/${m.id}`, { method: 'DELETE' })
    message.value = 'Material deleted.'
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Delete failed'
  }
}

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-8">
    <AppPageLoading v-if="loading" />
    <template v-else-if="module">
      <TrainerModuleNav :title="module.title" :status="module.status" />

      <section class="rounded-nexa-lg border border-nexa-border bg-white p-6">
        <h2 class="font-nexa-display text-xl">Materials (PDF / PowerPoint)</h2>
        <ul class="mt-3 space-y-2">
          <li
            v-for="m in module.materials"
            :key="m.id"
            class="flex flex-wrap items-center justify-between gap-3 rounded-nexa-sm border border-nexa-border px-3 py-2 text-sm"
          >
            <span>{{ m.fileName }} ({{ Math.round(m.fileSize / 1024) }} KB)</span>
            <AppButton variant="danger" @click="remove(m)">Delete</AppButton>
          </li>
          <li v-if="!module.materials?.length" class="text-nexa-secondary">None yet.</li>
        </ul>
        <div class="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".pdf,.ppt,.pptx,application/pdf"
            @change="file = ($event.target as HTMLInputElement).files?.[0] ?? null"
          />
          <AppButton :disabled="!file" :loading="uploading" @click="upload">
            Upload
          </AppButton>
        </div>
      </section>
      <p v-if="message" class="mt-3 text-sm text-nexa-success">{{ message }}</p>
      <p v-if="error" class="mt-3 text-sm text-nexa-error">{{ error }}</p>
    </template>
    <p v-else-if="error" class="text-nexa-error">{{ error }}</p>
  </div>
</template>
