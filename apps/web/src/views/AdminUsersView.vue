<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, ApiError } from '@/lib/api'
import type { Role } from '@/types'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

type AdminUser = {
  id: string
  name: string
  workId: string
  ic: string
  department: string
  role: Role
  createdAt: string
  _count: { enrollments: number; quizAttempts: number; modules: number }
}

const users = ref<AdminUser[]>([])
const error = ref('')
const message = ref('')
const loading = ref(true)
const resetFor = ref<string | null>(null)
const newPassword = ref('')

async function load() {
  loading.value = true
  try {
    users.value = await api('/api/admin/users')
  } finally {
    loading.value = false
  }
}

async function setRole(user: AdminUser, role: Role) {
  error.value = ''
  message.value = ''
  try {
    await api(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    })
    message.value = `Updated role for ${user.workId}.`
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Update failed'
  }
}

async function resetPassword(user: AdminUser) {
  error.value = ''
  message.value = ''
  if (newPassword.value.length < 8) {
    error.value = 'Password min 8 characters'
    return
  }
  try {
    await api(`/api/admin/users/${user.id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password: newPassword.value }),
    })
    message.value = `Password reset for ${user.workId}.`
    resetFor.value = null
    newPassword.value = ''
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Reset failed'
  }
}

onMounted(async () => {
  try {
    await load()
  } catch {
    error.value = 'Could not load users.'
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <h1 class="font-nexa-display text-3xl text-nexa-navy">Admin · Users</h1>
    <p class="mt-2 mb-6 text-nexa-secondary">Manage roles and reset passwords.</p>
    <p v-if="message" class="mb-3 text-sm text-nexa-success">{{ message }}</p>
    <p v-if="error" class="mb-3 text-sm text-nexa-error">{{ error }}</p>
    <AppPageLoading v-if="loading" />

    <div v-else class="overflow-x-auto rounded-nexa-lg border border-nexa-border bg-white">
      <table class="min-w-full text-left text-sm">
        <thead class="border-b border-nexa-border bg-nexa-surface">
          <tr>
            <th class="px-4 py-3">User</th>
            <th class="px-4 py-3">Department</th>
            <th class="px-4 py-3">Role</th>
            <th class="px-4 py-3">Activity</th>
            <th class="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in users" :key="u.id" class="border-b border-nexa-border align-top">
            <td class="px-4 py-3">
              <p class="font-medium">{{ u.name }}</p>
              <p class="text-nexa-secondary">{{ u.workId }} · IC {{ u.ic }}</p>
            </td>
            <td class="px-4 py-3">{{ u.department }}</td>
            <td class="px-4 py-3">
              <select
                class="rounded-nexa-sm border border-nexa-border px-2 py-1"
                :value="u.role"
                @change="setRole(u, ($event.target as HTMLSelectElement).value as Role)"
              >
                <option value="EMPLOYEE">EMPLOYEE</option>
                <option value="TRAINER">TRAINER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </td>
            <td class="px-4 py-3 text-nexa-secondary">
              {{ u._count.enrollments }} enroll · {{ u._count.quizAttempts }} attempts ·
              {{ u._count.modules }} modules
            </td>
            <td class="px-4 py-3">
              <div v-if="resetFor === u.id" class="flex flex-col gap-2 sm:flex-row sm:items-center">
                <AppInput v-model="newPassword" type="password" placeholder="New password" />
                <AppButton @click="resetPassword(u)">Save</AppButton>
                <AppButton variant="ghost" @click="resetFor = null">Cancel</AppButton>
              </div>
              <AppButton v-else variant="secondary" @click="resetFor = u.id; newPassword = ''">
                Reset password
              </AppButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
