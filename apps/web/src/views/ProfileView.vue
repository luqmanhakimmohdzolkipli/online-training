<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { api, ApiError } from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'
import AppField from '@/components/ui/AppField.vue'
import AppInput from '@/components/ui/AppInput.vue'

const auth = useAuthStore()
const profile = reactive({ name: '', department: '' })
const passwords = reactive({ currentPassword: '', newPassword: '' })
const message = ref('')
const error = ref('')
const pwMessage = ref('')
const pwError = ref('')
const savingProfile = ref(false)
const changingPassword = ref(false)
const loading = ref(!auth.user)

onMounted(() => {
  if (auth.user) {
    profile.name = auth.user.name
    profile.department = auth.user.department
    loading.value = false
  } else if (auth.token) {
    auth.fetchMe().then(() => {
      if (auth.user) {
        profile.name = auth.user.name
        profile.department = auth.user.department
      }
    }).finally(() => {
      loading.value = false
    })
  } else {
    loading.value = false
  }
})

async function saveProfile() {
  error.value = ''
  message.value = ''
  savingProfile.value = true
  try {
    const user = await api<typeof auth.user>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name: profile.name, department: profile.department }),
    })
    auth.user = user
    message.value = 'Profile saved.'
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Save failed'
  } finally {
    savingProfile.value = false
  }
}

async function changePassword() {
  pwError.value = ''
  pwMessage.value = ''
  changingPassword.value = true
  try {
    await api('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(passwords),
    })
    passwords.currentPassword = ''
    passwords.newPassword = ''
    pwMessage.value = 'Password updated.'
  } catch (e) {
    pwError.value = e instanceof ApiError ? e.message : 'Password change failed'
  } finally {
    changingPassword.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Profile</h1>
    <p class="mt-2 mb-8 text-nexa-secondary">Update your details or password.</p>

    <AppPageLoading v-if="loading" />

    <template v-else>
    <form class="space-y-4 rounded-nexa-lg border border-nexa-border bg-white p-6" @submit.prevent="saveProfile">
      <AppField label="Work ID">
        <AppInput :model-value="auth.user?.workId ?? ''" disabled />
      </AppField>
      <AppField label="IC">
        <AppInput :model-value="auth.user?.ic ?? ''" disabled />
      </AppField>
      <AppField label="Name">
        <AppInput v-model="profile.name" required />
      </AppField>
      <AppField label="Department">
        <AppInput v-model="profile.department" required />
      </AppField>
      <p v-if="message" class="text-sm text-nexa-success">{{ message }}</p>
      <p v-if="error" class="text-sm text-nexa-error">{{ error }}</p>
      <AppButton type="submit" :loading="savingProfile">Save profile</AppButton>
    </form>

    <form class="mt-8 space-y-4 rounded-nexa-lg border border-nexa-border bg-white p-6" @submit.prevent="changePassword">
      <h2 class="font-nexa-display text-xl">Change password</h2>
      <AppField label="Current password">
        <AppInput v-model="passwords.currentPassword" type="password" required />
      </AppField>
      <AppField label="New password (min 8)">
        <AppInput v-model="passwords.newPassword" type="password" required />
      </AppField>
      <p v-if="pwMessage" class="text-sm text-nexa-success">{{ pwMessage }}</p>
      <p v-if="pwError" class="text-sm text-nexa-error">{{ pwError }}</p>
      <AppButton type="submit" :loading="changingPassword">Update password</AppButton>
    </form>
    </template>
  </div>
</template>
