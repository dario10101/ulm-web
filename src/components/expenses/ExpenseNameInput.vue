<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from 'vue'

import { suggestExpenseNames } from '@/services/expensesApi'

// Input de nombre de gasto con sugerencias de nombres ya usados. Las
// sugerencias son un extra: se piden en segundo plano (con debounce) y si la
// API falla o tarda, el input sigue funcionando igual, sin mensajes de error.
const model = defineModel<string>({ required: true })

const props = withDefaults(
  defineProps<{
    placeholder?: string
    inputClass?: string
    required?: boolean
    ariaLabel?: string
  }>(),
  { placeholder: '', inputClass: '', required: false, ariaLabel: undefined },
)

// commit: el usuario confirmo un valor (Enter, eligio una sugerencia o salio
// del campo). Lo usa el filtro para no pedir a la API en cada tecla.
// select: el usuario eligio una sugerencia (no lo escribio a mano). Lo usa el
// alta para prellenar el resto del formulario con el ultimo gasto de ese nombre.
const emit = defineEmits<{ commit: [value: string]; select: [value: string] }>()

const DEBOUNCE_MS = 250

const listId = useId()
const suggestions = ref<string[]>([])
const open = ref(false)
const highlighted = ref(-1)
let timer: ReturnType<typeof setTimeout> | undefined
// Solo se pinta la respuesta de la ultima consulta (una lenta y vieja no pisa
// a una nueva).
let requestSeq = 0

const visibleSuggestions = computed(() =>
  suggestions.value.filter((s) => s !== model.value.trim().toUpperCase()),
)
const showList = computed(() => open.value && visibleSuggestions.value.length > 0)

function scheduleFetch(prefix: string) {
  clearTimeout(timer)
  if (!prefix.trim()) {
    suggestions.value = []
    return
  }
  timer = setTimeout(async () => {
    const seq = ++requestSeq
    try {
      const result = await suggestExpenseNames(prefix.trim())
      if (seq === requestSeq) {
        suggestions.value = result
        highlighted.value = -1
      }
    } catch {
      if (seq === requestSeq) suggestions.value = []
    }
  }, DEBOUNCE_MS)
}

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value.toUpperCase()
  model.value = value
  open.value = true
  scheduleFetch(value)
}

function pick(value: string) {
  model.value = value
  open.value = false
  suggestions.value = []
  emit('commit', value)
  emit('select', value)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' && showList.value) {
    event.preventDefault()
    highlighted.value = (highlighted.value + 1) % visibleSuggestions.value.length
  } else if (event.key === 'ArrowUp' && showList.value) {
    event.preventDefault()
    const n = visibleSuggestions.value.length
    highlighted.value = (highlighted.value - 1 + n) % n
  } else if (event.key === 'Enter') {
    if (showList.value && highlighted.value >= 0) {
      event.preventDefault()
      pick(visibleSuggestions.value[highlighted.value])
    } else {
      open.value = false
      emit('commit', model.value)
    }
  } else if (event.key === 'Escape') {
    open.value = false
  }
}

function onBlur() {
  open.value = false
  emit('commit', model.value)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="relative">
    <input
      :value="model"
      type="text"
      maxlength="200"
      autocomplete="off"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="showList"
      :aria-controls="listId"
      :aria-label="props.ariaLabel"
      :placeholder="props.placeholder"
      :required="props.required"
      class="uppercase"
      :class="props.inputClass"
      @input="onInput"
      @keydown="onKeydown"
      @focus="open = true"
      @blur="onBlur"
    />
    <ul
      v-if="showList"
      :id="listId"
      role="listbox"
      class="absolute left-0 z-20 mt-1 max-h-60 w-full min-w-48 overflow-y-auto rounded-lg border border-subtle bg-surface py-1 text-sm shadow-lg"
    >
      <!-- mousedown.prevent: elegir antes del blur del input. -->
      <li
        v-for="(suggestion, index) in visibleSuggestions"
        :key="suggestion"
        role="option"
        :aria-selected="index === highlighted"
        class="cursor-pointer truncate px-3 py-1.5 text-foreground"
        :class="index === highlighted ? 'bg-surface-hover' : 'hover:bg-surface-hover'"
        @mousedown.prevent="pick(suggestion)"
      >
        {{ suggestion }}
      </li>
    </ul>
  </div>
</template>
