<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'

const auth = useAuthStore()
const router = useRouter()
const form = reactive({
  name: '',
  workId: '',
  ic: '',
  department: '',
  password: '',
  role: 'EMPLOYEE' as 'EMPLOYEE' | 'TRAINER',
})
const error = ref('')

async function submit() {
  error.value = ''
  try {
    await auth.register({ ...form })
    router.push(form.role === 'TRAINER' ? '/trainer' : '/dashboard')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Registration failed'
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg px-4 py-12">
    <h1 class="mb-2 font-nexa-display text-3xl text-nexa-navy">Register</h1>
    <p class="mb-8 text-nexa-secondary">Create an employee or trainer account.</p>
    <form class="space-y-5 rounded-nexa-lg border border-nexa-border bg-white p-6 shadow-nexa-card" @submit.prevent="submit">
      <AppField label="Account type">
        <div class="grid grid-cols-2 gap-3">
          <label
            class="flex cursor-pointer items-center justify-center gap-2 rounded-nexa-sm border px-4 py-3 text-sm font-semibold transition"
            :class="
              form.role === 'EMPLOYEE'
                ? 'border-nexa-teal bg-nexa-surface text-nexa-teal'
                : 'border-nexa-border bg-white text-nexa-navy hover:bg-nexa-surface'
            "
          >
            <input v-model="form.role" type="radio" value="EMPLOYEE" class="sr-only" />
            Employee
          </label>
          <label
            class="flex cursor-pointer items-center justify-center gap-2 rounded-nexa-sm border px-4 py-3 text-sm font-semibold transition"
            :class="
              form.role === 'TRAINER'
                ? 'border-nexa-teal bg-nexa-surface text-nexa-teal'
                : 'border-nexa-border bg-white text-nexa-navy hover:bg-nexa-surface'
            "
          >
            <input v-model="form.role" type="radio" value="TRAINER" class="sr-only" />
            Trainer
          </label>
        </div>
      </AppField>
      <AppField label="Name">
        <AppInput v-model="form.name" required />
      </AppField>
      <AppField label="Work ID">
        <AppInput v-model="form.workId" required />
      </AppField>
      <AppField label="IC (Malaysian NRIC, 12 digits)">
        <AppInput v-model="form.ic" required placeholder="900101015555" />
      </AppField>
      <AppField label="Department">
        <AppInput v-model="form.department" required />
      </AppField>
      <AppField label="Password (min 8 characters)">
        <AppInput v-model="form.password" type="password" required />
      </AppField>
      <p v-if="error" class="text-sm text-nexa-error">{{ error }}</p>
      <p class="rounded-nexa-sm bg-nexa-surface p-3 text-sm text-nexa-secondary">
        We collect your name, work ID, IC, and department to run internal skills training and track module progress.
        IC is used only to verify your account (login recovery). Do not share passwords.
      </p>
      <AppButton type="submit" :loading="auth.loading" class="w-full">
        {{
          auth.loading
            ? 'Creating account…'
            : form.role === 'TRAINER'
              ? 'Create trainer account'
              : 'Create employee account'
        }}
      </AppButton>
    </form>
  </div>
</template>
