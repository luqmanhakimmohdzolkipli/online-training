<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'

const auth = useAuthStore()
const router = useRouter()
const form = reactive({ workId: '', password: '' })
const error = ref('')

async function submit() {
  error.value = ''
  try {
    await auth.login(form.workId, form.password)
    router.push(auth.isTrainer ? '/trainer' : '/dashboard')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Login failed'
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-12">
    <h1 class="mb-2 font-nexa-display text-3xl text-nexa-navy">Log in</h1>
    <p class="mb-8 text-nexa-secondary">Use your work ID and password.</p>
    <form class="space-y-5 rounded-nexa-lg border border-nexa-border bg-white p-6 shadow-nexa-card" @submit.prevent="submit">
      <AppField label="Work ID">
        <AppInput v-model="form.workId" required placeholder="EMP001" />
      </AppField>
      <AppField label="Password">
        <AppInput v-model="form.password" type="password" required />
      </AppField>
      <p v-if="error" class="text-sm text-nexa-error">{{ error }}</p>
      <AppButton type="submit" :loading="auth.loading" class="w-full">
        {{ auth.loading ? 'Logging in…' : 'Log in' }}
      </AppButton>
    </form>
    <p class="mt-4 text-sm text-nexa-secondary">
      <RouterLink to="/forgot-password" class="font-medium text-nexa-teal hover:underline">Forgot password?</RouterLink>
    </p>
    <p class="mt-2 text-sm text-nexa-secondary">
      New here?
      <RouterLink to="/register" class="font-medium text-nexa-teal hover:underline">Register</RouterLink>
    </p>
  </div>
</template>
