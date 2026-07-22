<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppButton from '@/components/ui/AppButton.vue'

const auth = useAuthStore()

function logout() {
  auth.logout()
  window.location.href = '/login'
}
</script>

<template>
  <header class="border-b border-nexa-border bg-white">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
      <RouterLink to="/" class="font-nexa-display text-xl font-semibold text-nexa-navy">
        Online Training
      </RouterLink>
      <nav class="flex flex-wrap items-center gap-3 text-sm">
        <template v-if="auth.isAuthenticated">
          <RouterLink class="text-nexa-teal hover:underline" to="/modules">Modules</RouterLink>
          <RouterLink
            v-if="auth.isTrainer"
            class="text-nexa-teal hover:underline"
            to="/trainer"
          >
            Trainer
          </RouterLink>
          <RouterLink
            v-if="auth.isAdmin"
            class="text-nexa-teal hover:underline"
            to="/admin/users"
          >
            Admin
          </RouterLink>
          <RouterLink
            v-if="auth.isTrainer"
            class="text-nexa-teal hover:underline"
            to="/trainer/analytics"
          >
            Analytics
          </RouterLink>
          <RouterLink
            v-else
            class="text-nexa-teal hover:underline"
            to="/dashboard"
          >
            Dashboard
          </RouterLink>
          <RouterLink
            v-if="auth.isTrainer"
            class="text-nexa-teal hover:underline"
            to="/reports"
          >
            Reports
          </RouterLink>
          <RouterLink class="text-nexa-teal hover:underline" to="/profile">Profile</RouterLink>
          <span class="text-nexa-secondary">{{ auth.user?.name }} · {{ auth.user?.role }}</span>
          <AppButton variant="ghost" @click="logout">Log out</AppButton>
        </template>
        <template v-else>
          <RouterLink class="text-nexa-teal hover:underline" to="/login">Log in</RouterLink>
          <RouterLink to="/register">
            <AppButton>Register</AppButton>
          </RouterLink>
        </template>
      </nav>
    </div>
  </header>
</template>
