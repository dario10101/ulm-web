<script setup lang="ts">
/** Fila de dias de una tarea: marcados los que ya existen, un click alterna. */
export interface DayOption {
  value: number
  label: string
  /** Motivo por el que el dia no se puede cambiar (ausente = se puede). */
  lockedReason?: string
}

const props = defineProps<{ options: DayOption[] }>()
const days = defineModel<number[]>({ required: true })

function toggle(option: DayOption) {
  if (option.lockedReason) return
  days.value = days.value.includes(option.value)
    ? days.value.filter((day) => day !== option.value)
    : [...days.value, option.value].sort((a, b) => a - b)
}
</script>

<template>
  <div class="flex flex-wrap gap-1.5" role="group" aria-label="Days">
    <button
      v-for="option in props.options"
      :key="option.value"
      type="button"
      class="rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      :class="
        days.includes(option.value)
          ? 'bg-accent text-white'
          : 'bg-surface-hover text-muted enabled:hover:text-foreground'
      "
      :aria-pressed="days.includes(option.value)"
      :disabled="!!option.lockedReason"
      :title="option.lockedReason"
      @click="toggle(option)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
