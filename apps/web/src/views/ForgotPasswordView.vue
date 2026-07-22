<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'

const router = useRouter()
const form = reactive({ workId: '', ic: '', newPassword: '' })
const error = ref('')
const done = ref(false)
const submitting = ref(false)

async function submit() {
  error.value = ''
  submitting.value = true
  try {
    await api('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(form),
    })
    done.value = true
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Reset failed'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg px-4 py-12">
    <h1 class="mb-2 font-nexa-display text-3xl text-nexa-navy">Reset password</h1>
    <p class="mb-8 text-nexa-secondary">Verify with work ID and IC, then set a new password.</p>

    <div v-if="done" class="rounded-nexa-lg border border-nexa-border bg-white p-6">
      <p class="text-nexa-success">Password updated. You can log in now.</p>
      <AppButton class="mt-4" @click="router.push('/login')">Go to login</AppButton>
    </div>

    <form v-else class="space-y-5 rounded-nexa-lg border border-nexa-border bg-white p-6 shadow-nexa-card" @submit.prevent="submit">
      <AppField label="Work ID">
        <AppInput v-model="form.workId" required />
      </AppField>
      <AppField label="IC (12 digits)">
        <AppInput v-model="form.ic" required />
      </AppField>
      <AppField label="New password (min 8)">
        <AppInput v-model="form.newPassword" type="password" required />
      </AppField>
      <p v-if="error" class="text-sm text-nexa-error">{{ error }}</p>
      <AppButton type="submit" class="w-full" :loading="submitting">Reset password</AppButton>
      <p class="text-center text-sm">
        <RouterLink to="/login" class="text-nexa-teal hover:underline">Back to login</RouterLink>
      </p>
    </form>
  </div>
</template>
