<script setup lang="ts">
defineProps<{
  modelValue: string | number
  type?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
}>()
defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <input
    class="w-full rounded-nexa-sm border border-nexa-border bg-white px-4 py-3 text-nexa-navy placeholder:text-nexa-secondary focus:border-nexa-sky focus:outline-none focus:shadow-nexa-focus disabled:cursor-not-allowed disabled:bg-nexa-surface disabled:text-nexa-secondary"
    :type="type ?? 'text'"
    :value="modelValue"
    :placeholder="placeholder"
    :required="required"
    :disabled="disabled"
    @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
