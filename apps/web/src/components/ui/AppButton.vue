<script setup lang="ts">
import AppSpinner from '@/components/ui/AppSpinner.vue'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
  }>(),
  { variant: 'primary', type: 'button', disabled: false, loading: false },
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    class="inline-flex items-center justify-center gap-2 rounded-nexa-sm px-6 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:shadow-nexa-focus disabled:cursor-not-allowed disabled:bg-nexa-disabled-bg disabled:text-nexa-disabled-text disabled:border-nexa-disabled-bg"
    :class="{
      'bg-nexa-teal text-white hover:bg-nexa-teal-hover active:bg-nexa-teal-active': variant === 'primary' && !disabled && !loading,
      'border border-nexa-teal bg-white text-nexa-teal hover:bg-nexa-surface': variant === 'secondary' && !disabled && !loading,
      'bg-transparent text-nexa-teal hover:bg-nexa-surface': variant === 'ghost' && !disabled && !loading,
      'bg-nexa-error text-white hover:bg-nexa-error-hover': variant === 'danger' && !disabled && !loading,
    }"
  >
    <AppSpinner v-if="loading" size="sm" />
    <slot />
  </button>
</template>
