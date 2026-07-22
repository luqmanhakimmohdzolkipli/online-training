<script setup lang="ts">
import { ref } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/AppHeader.vue'
import AppPageLoading from '@/components/ui/AppPageLoading.vue'

const auth = useAuthStore()
const router = useRouter()
const routeLoading = ref(false)

router.beforeEach(() => {
  routeLoading.value = true
})

router.afterEach(() => {
  routeLoading.value = false
})
</script>

<template>
  <div class="min-h-screen bg-nexa-cream font-nexa-ui text-nexa-navy">
    <AppHeader />
    <main class="relative">
      <RouterView />
      <div
        v-if="auth.bootstrapping || routeLoading"
        class="absolute inset-0 z-10 flex items-start justify-center bg-nexa-cream/80 pt-16"
      >
        <AppPageLoading />
      </div>
    </main>
  </div>
</template>
