<script setup lang="ts">
import { PAGE_SIZE_OPTIONS } from '@/composables/usePageSize'

// Pie de una lista paginada: "Page X of Y (N total)", selector de registros
// por pagina y Previous/Next. Cambiar el tamano emite `update:pageSize`; quien
// lo usa vuelve a la pagina 1 y pide de nuevo.
const props = defineProps<{
  page: number
  totalPages: number
  total: number
  pageSize: number
}>()

const emit = defineEmits<{
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
}>()

function onPageSizeChange(event: Event) {
  emit('update:pageSize', Number((event.target as HTMLSelectElement).value))
}
</script>

<template>
  <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
    <span> Page {{ props.page }} of {{ props.totalPages || 1 }} ({{ props.total }} total) </span>
    <div class="flex flex-wrap items-center gap-3">
      <label class="flex items-center gap-1.5 text-xs">
        <span>Rows per page</span>
        <select
          :value="props.pageSize"
          data-test="page-size"
          class="rounded-md border border-subtle bg-surface px-1.5 py-1 text-xs text-foreground"
          @change="onPageSizeChange"
        >
          <option v-for="size in PAGE_SIZE_OPTIONS" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
      <div class="flex gap-2">
        <button
          type="button"
          class="rounded-md border border-subtle px-2.5 py-1 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="props.page <= 1"
          @click="emit('update:page', props.page - 1)"
        >
          Previous
        </button>
        <button
          type="button"
          class="rounded-md border border-subtle px-2.5 py-1 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="props.page >= props.totalPages"
          @click="emit('update:page', props.page + 1)"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>
