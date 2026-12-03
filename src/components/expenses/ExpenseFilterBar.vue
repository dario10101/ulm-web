<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'

import ExpenseNameInput from '@/components/expenses/ExpenseNameInput.vue'
import DateFilterControls from '@/components/finance/DateFilterControls.vue'
import MultiSelectMenu, { type MultiSelectOption } from '@/components/finance/MultiSelectMenu.vue'
import TagFilterMenu from '@/components/finance/TagFilterMenu.vue'
import { useExpenseOptions } from '@/composables/useExpenseOptions'
import { financeColorClasses } from '@/config/financeVisuals'
import {
  defaultExpenseFilters,
  hasExtraExpenseFilters,
  patchExpenseFilters,
  type ExpenseFilterState,
} from '@/lib/expenseFilters'

// Barra de filtros en dos filas: arriba "que y cuando" (fecha + nombre), abajo
// los filtros de catalogo y monto (hace wrap en pantallas chicas). Emite un estado nuevo en cada cambio: quien la usa decide que
// pedir a la API con expenseFilterQuery().
const model = defineModel<ExpenseFilterState>({ required: true })
// singleMonth: la fecha es un año + mes obligatorios (vista diaria del analisis).
const props = withDefaults(defineProps<{ singleMonth?: boolean }>(), { singleMonth: false })

const { categories, paymentMethods, tags, ensureLoaded } = useExpenseOptions()
onMounted(ensureLoaded)

function update(patch: Partial<ExpenseFilterState>) {
  model.value = patchExpenseFilters(model.value, patch)
}

// Proxy get/set por campo para poder usar v-model en cada control sin mutar
// el objeto recibido.
function field<K extends keyof ExpenseFilterState>(key: K) {
  return computed<ExpenseFilterState[K]>({
    get: () => model.value[key],
    set: (value) => update({ [key]: value } as Partial<ExpenseFilterState>),
  })
}

const categoryIds = field('categoryIds')
const tagIds = field('tagIds')
const paymentMethodIds = field('paymentMethodIds')
const minAmount = field('minAmount')
const maxAmount = field('maxAmount')

const categoryOptions = computed<MultiSelectOption[]>(() =>
  categories.value.map((c) => ({
    id: c.id,
    label: c.name,
    colorClass: financeColorClasses(c.color_key).text,
  })),
)
const paymentMethodOptions = computed<MultiSelectOption[]>(() =>
  paymentMethods.value.map((m) => ({
    id: m.id,
    label: m.name,
    colorClass: financeColorClasses(m.color_key).text,
  })),
)

// El nombre se edita en un borrador y se aplica al confirmar (Enter, elegir
// una sugerencia o salir del campo), no en cada tecla.
const nameDraft = ref(model.value.name)
watch(
  () => model.value.name,
  (name) => (nameDraft.value = name),
)

function commitName(value: string) {
  const name = value.trim()
  if (name !== model.value.name) update({ name })
}

function clearName() {
  nameDraft.value = ''
  commitName('')
}

const hasExtraFilters = computed(() => hasExtraExpenseFilters(model.value))

function clearExtraFilters() {
  const defaults = defaultExpenseFilters()
  update({
    categoryIds: defaults.categoryIds,
    paymentMethodIds: defaults.paymentMethodIds,
    tagIds: defaults.tagIds,
    minAmount: defaults.minAmount,
    maxAmount: defaults.maxAmount,
    name: defaults.name,
  })
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <!-- Fila 1: cuando (fecha) y que (nombre exacto) -->
    <div class="flex flex-wrap items-center gap-2">
      <DateFilterControls v-model="model" :single-month="props.singleMonth" />

      <span class="mx-1 hidden h-5 w-px bg-subtle sm:block" />

      <div
        class="flex h-8 w-full items-center gap-1.5 rounded-lg border border-subtle bg-surface pl-2 text-xs focus-within:border-accent-text/50 sm:w-64"
        title="Exact name, not case sensitive. Press Enter to apply."
      >
        <Search class="h-3.5 w-3.5 shrink-0 text-muted" />
        <ExpenseNameInput
          v-model="nameDraft"
          class="min-w-0 flex-1"
          placeholder="Exact name"
          aria-label="Expense name (exact match)"
          input-class="h-7 w-full bg-transparent pr-2 text-foreground outline-none placeholder:normal-case"
          @commit="commitName"
        />
        <button
          v-if="nameDraft"
          type="button"
          title="Clear name"
          class="mr-1 shrink-0 rounded p-0.5 text-muted hover:text-ruby-text"
          @click="clearName"
        >
          <X class="h-3 w-3" />
        </button>
      </div>
    </div>

    <!-- Fila 2: catalogos y monto, todos opcionales -->
    <div class="flex flex-wrap items-center gap-2">
      <MultiSelectMenu
        v-model="categoryIds"
        :options="categoryOptions"
        all-label="All categories"
        noun="categories"
        aria-label="Categories"
      />
      <MultiSelectMenu
        v-model="paymentMethodIds"
        :options="paymentMethodOptions"
        all-label="All methods"
        noun="methods"
        aria-label="Payment methods"
      />

      <TagFilterMenu v-model="tagIds" :tags="tags" />

      <!-- Rango de monto: .lazy para pedir a la API al confirmar, no por tecla -->
      <div
        class="flex h-8 items-center gap-1 rounded-lg border border-subtle bg-surface px-2 text-xs text-muted"
      >
        <span>$</span>
        <input
          v-model.lazy="minAmount"
          type="number"
          min="0"
          step="0.01"
          placeholder="Min"
          aria-label="Min amount"
          class="w-20 bg-transparent text-foreground outline-none"
        />
        <span>–</span>
        <input
          v-model.lazy="maxAmount"
          type="number"
          min="0"
          step="0.01"
          placeholder="Max"
          aria-label="Max amount"
          class="w-20 bg-transparent text-foreground outline-none"
        />
      </div>

      <button
        v-if="hasExtraFilters"
        type="button"
        title="Clear name, category, method, tag and amount filters"
        class="flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:text-ruby-text"
        @click="clearExtraFilters"
      >
        <X class="h-3.5 w-3.5" />
        Clear
      </button>
    </div>
  </div>
</template>
