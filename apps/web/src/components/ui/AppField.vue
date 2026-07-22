<script setup lang="ts">
defineProps<{
  label: string
  error?: string
}>()
</script>

<template>
  <label class="block space-y-2">
    <span class="text-sm font-medium text-nexa-navy">{{ label }}</span>
    <slot />
    <span v-if="error" class="block text-sm text-nexa-error">{{ error }}</span>
  </label>
</template>
