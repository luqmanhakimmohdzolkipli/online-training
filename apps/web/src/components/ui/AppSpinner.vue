<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { size: 'md' },
)
</script>

<template>
  <span
    role="status"
    aria-label="Loading"
    class="inline-block animate-spin rounded-full border-2 border-nexa-teal/25 border-t-nexa-teal"
    :class="{
      'h-4 w-4': size === 'sm',
      'h-8 w-8': size === 'md',
      'h-12 w-12': size === 'lg',
    }"
  />
</template>
