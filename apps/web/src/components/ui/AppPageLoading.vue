<script setup lang="ts">
import AppSpinner from '@/components/ui/AppSpinner.vue'

withDefaults(
  defineProps<{
    message?: string
    compact?: boolean
  }>(),
  { message: 'Loading…', compact: false },
)
</script>

<template>
  <div
    class="flex flex-col items-center justify-center gap-3 text-center"
    :class="compact ? 'py-6' : 'py-12'"
    role="status"
    :aria-label="message"
  >
    <AppSpinner />
    <p class="text-sm text-nexa-secondary">{{ message }}</p>
  </div>
</template>
