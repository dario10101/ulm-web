<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed, onMounted } from 'vue'

import MultiSelectMenu, { type MultiSelectOption } from '@/components/finance/MultiSelectMenu.vue'
import TagFilterMenu from '@/components/finance/TagFilterMenu.vue'
import { useExpenseOptions } from '@/composables/useExpenseOptions'
import { useIncomeOptions } from '@/composables/useIncomeOptions'
import { financeColorClasses } from '@/config/financeVisuals'
import { MONTH_SHORT_EN } from '@/lib/date'
import { sourceColor, subcategoryColor } from '@/lib/incomeColors'
import {
  hasCatalogFilters,
  patchIncomeVsExpensesFilters,
  type IncomeVsExpensesFilters,
  type IncomeVsExpensesView,
} from '@/lib/incomeVsExpensesFilters'

// Barra de filtros de "Income vs expenses": misma ubicacion y estilo que las
// de Expenses/Income, pero cada vista muestra solo los controles que aplican
// (ver incomeVsExpensesFilters.ts). Los tags son los mismos de gastos e
// ingresos; categorias (gastos) y fuentes/subcategorias (ingresos) filtran
// solo su lado, por eso van agrupados con una etiqueta de a que lado aplican.
const props = defineProps<{ view: IncomeVsExpensesView }>()
const model = defineModel<IncomeVsExpensesFilters>({ required: true })

const { tags, categories, ensureLoaded } = useExpenseOptions()
const { sources, subcategories, ensureLoaded: ensureIncomeOptionsLoaded } = useIncomeOptions()
onMounted(() => {
  ensureLoaded()
  ensureIncomeOptionsLoaded()
})

const CURRENT_YEAR = new Date().getFullYear()
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR - i)

function update(patch: Partial<IncomeVsExpensesFilters>) {
  const next = { ...patch }
  // Al cambiar las fuentes, las subcategorias elegidas de fuentes que ya no
  // estan dejarian el filtro vacio sin que se note: se quitan.
  if (patch.sourceIds) {
    const allowed = new Set(subcategoriesInScope(patch.sourceIds).map((s) => s.id))
    next.subcategoryIds = (patch.subcategoryIds ?? model.value.subcategoryIds).filter((id) =>
      allowed.has(id),
    )
  }
  model.value = patchIncomeVsExpensesFilters(model.value, next)
}

function field<K extends keyof IncomeVsExpensesFilters>(key: K) {
  return computed<IncomeVsExpensesFilters[K]>({
    get: () => model.value[key],
    set: (value) => update({ [key]: value } as Partial<IncomeVsExpensesFilters>),
  })
}

const year = field('year')
const month = field('month')
const tagIds = field('tagIds')
const tagId = field('tagId')
const categoryIds = field('categoryIds')
const sourceIds = field('sourceIds')
const subcategoryIds = field('subcategoryIds')

const showDate = computed(() => props.view !== 'year')
const showTags = computed(() => props.view !== 'tags')
const showCatalogs = computed(() => hasCatalogFilters(props.view))
// Mes visible en la vista por tags (opcional) y en la diaria (obligatorio).
const showMonth = computed(() => props.view === 'tags' || props.view === 'day')

const categoryOptions = computed<MultiSelectOption[]>(() =>
  categories.value.map((c) => ({
    id: c.id,
    label: c.name,
    colorClass: financeColorClasses(c.color_key).text,
  })),
)

const sourceOptions = computed<MultiSelectOption[]>(() =>
  [...sources.value]
    .sort((a, b) => a.id - b.id)
    .map((s) => ({ id: s.id, label: s.name, colorClass: sourceColor(sources.value, s.id) })),
)

function subcategoriesInScope(selectedSources: number[]) {
  return subcategories.value.filter(
    (s) => !selectedSources.length || selectedSources.includes(s.source_id),
  )
}

// Subcategorias de las fuentes elegidas (o de todas). Los nombres se repiten
// entre fuentes (ej. EXTRA en Salario y en Venta): con mas de una fuente en
// juego se agrega la fuente a la etiqueta.
const subcategoryOptions = computed<MultiSelectOption[]>(() => {
  const inScope = subcategoriesInScope(model.value.sourceIds)
  const multipleSources = new Set(inScope.map((s) => s.source_id)).size > 1
  const sourceName = (id: number) => sources.value.find((s) => s.id === id)?.name ?? ''
  return inScope.map((s) => ({
    id: s.id,
    label: multipleSources ? `${s.name} · ${sourceName(s.source_id)}` : s.name,
    colorClass: subcategoryColor(subcategories.value, s.id),
  }))
})

// Tags multiples y catalogos se muestran en las mismas vistas (las de periodo).
const hasExtraFilters = computed(
  () =>
    showCatalogs.value &&
    (model.value.tagIds.length > 0 ||
      model.value.categoryIds.length > 0 ||
      model.value.sourceIds.length > 0 ||
      model.value.subcategoryIds.length > 0),
)

function clearExtraFilters() {
  update({ tagIds: [], categoryIds: [], sourceIds: [], subcategoryIds: [] })
}

const CONTROL =
  'h-8 rounded-lg border border-subtle bg-surface px-2 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-40'
const GROUP_LABEL = 'text-[11px] font-medium uppercase tracking-wide text-muted'
</script>

<template>
  <div class="flex flex-col gap-2">
    <!-- Fila 1: fecha y tags (aplican a ambos lados) -->
    <div class="flex flex-wrap items-center gap-2">
      <template v-if="showDate">
        <span :class="GROUP_LABEL">
          {{ view === 'month' ? 'Year' : 'Date' }}
        </span>
        <select v-model="year" aria-label="Year" data-test="year" :class="CONTROL">
          <option v-if="view === 'tags'" :value="null">Any year</option>
          <option v-for="option in YEAR_OPTIONS" :key="option" :value="option">
            {{ option }}
          </option>
        </select>
        <select
          v-if="showMonth"
          v-model="month"
          aria-label="Month"
          data-test="month"
          :disabled="!model.year"
          :class="CONTROL"
        >
          <option v-if="view === 'tags'" :value="null">Any month</option>
          <option v-for="(name, index) in MONTH_SHORT_EN" :key="name" :value="index + 1">
            {{ name }}
          </option>
        </select>
      </template>

      <!-- Por tags: un unico tag obligatorio (el pastel compara sus ingresos y gastos). -->
      <template v-if="view === 'tags'">
        <span class="mx-1 hidden h-5 w-px bg-subtle sm:block" />
        <span :class="GROUP_LABEL">Tag</span>
        <select
          v-model="tagId"
          aria-label="Tag"
          data-test="single-tag"
          :class="[CONTROL, 'max-w-44']"
        >
          <option v-if="!tags.length" :value="null" disabled>No tags yet</option>
          <option v-for="tag in tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
        </select>
      </template>

      <span v-if="showDate && showTags" class="mx-1 hidden h-5 w-px bg-subtle sm:block" />

      <template v-if="showTags">
        <TagFilterMenu v-model="tagIds" :tags="tags" />
        <span class="text-[11px] text-muted">Tags apply to both incomes and expenses.</span>
      </template>
    </div>

    <!-- Fila 2: filtros de un solo lado -->
    <div v-if="showCatalogs" class="flex flex-wrap items-center gap-2">
      <span :class="GROUP_LABEL">Income</span>
      <MultiSelectMenu
        v-model="sourceIds"
        :options="sourceOptions"
        all-label="All sources"
        noun="sources"
        data-test="sources"
      />
      <MultiSelectMenu
        v-model="subcategoryIds"
        :options="subcategoryOptions"
        all-label="All subcategories"
        noun="subcategories"
        data-test="subcategories"
      />

      <span class="mx-1 hidden h-5 w-px bg-subtle sm:block" />

      <span :class="GROUP_LABEL">Expenses</span>
      <MultiSelectMenu
        v-model="categoryIds"
        :options="categoryOptions"
        all-label="All categories"
        noun="categories"
        data-test="categories"
      />

      <button
        v-if="hasExtraFilters"
        type="button"
        title="Clear tag, source, subcategory and category filters"
        class="flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:text-ruby-text"
        @click="clearExtraFilters"
      >
        <X class="h-3.5 w-3.5" />
        Clear
      </button>
    </div>
  </div>
</template>
