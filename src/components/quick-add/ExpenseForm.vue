<script setup lang="ts">
import { X } from '@lucide/vue'
import { onDeactivated, onMounted, ref } from 'vue'

import ExpenseNameInput from '@/components/expenses/ExpenseNameInput.vue'
import NewCatalogLink from '@/components/finance/NewCatalogLink.vue'
import TagPicker from '@/components/finance/TagPicker.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import { useExpenseOptions } from '@/composables/useExpenseOptions'
import { financeColorClasses, financeIcon } from '@/config/financeVisuals'
import { formatAmountInput, parseAmountInput, toAmountInput } from '@/lib/currency'
import { todayIsoDate } from '@/lib/date'
import { ApiError } from '@/lib/http'
import { createExpense, getLastExpenseByName } from '@/services/expensesApi'
import type { Expense } from '@/types/expense'

// Formulario de gasto: end-to-end real contra la API (ver expensesApi).
// Categoria y metodo de pago no tienen valor por defecto: el usuario tiene
// que elegir uno a proposito. Los tags son multi-seleccion (expenseTagIds).
const {
  categories: expenseCategories,
  paymentMethods: expensePaymentMethods,
  tags: expenseTagChoices,
  ensureLoaded: ensureExpenseOptionsLoaded,
} = useExpenseOptions()
const expenseName = ref('')
const expenseValue = ref('')
const expenseDate = ref(todayIsoDate())
const expensePaymentMethodId = ref<number | null>(null)
const expenseCategoryId = ref<number | null>(null)
const expenseTagIds = ref<number[]>([])
const expenseNoteOpen = ref(false)
const expenseNote = ref('')
const expenseSubmitting = ref(false)
const expenseError = ref<string | null>(null)
const expenseSaved = ref(false)

// Formatea el monto mientras se escribe: "." de miles y "," decimal
// (ej. 10345456,5 -> 10.345.456,5), ver formatAmountInput.
function onExpenseAmountInput(event: Event) {
  const input = event.target as HTMLInputElement
  expenseValue.value = formatAmountInput(input.value)
  // Si el formato no cambia el valor (ej. un tercer decimal), Vue no
  // re-renderiza y quedaria visible el caracter que se acaba de descartar.
  input.value = expenseValue.value
}

// Al elegir un nombre sugerido se prellenan monto, metodo de pago, categoria
// y tags con los del ultimo gasto de ese nombre. Reglas:
// - Solo campos vacios: no se pisa lo que el usuario ya eligio, tampoco si lo
//   elige mientras llega la respuesta (se revisa al aplicar, no al pedir).
// - Solo opciones activas: el ultimo gasto puede usar un catalogo archivado
//   que ya no aparece en el formulario; ese campo queda vacio.
// - Si cambio el nombre o se eligio otro despues, la respuesta se descarta.
// Es un extra: si la API falla, el formulario sigue igual, sin error.
let prefillSeq = 0

async function prefillFromLastExpense(name: string) {
  const seq = ++prefillSeq
  let last: Expense | null
  try {
    ;[last] = await Promise.all([getLastExpenseByName(name), ensureExpenseOptionsLoaded()])
  } catch {
    return
  }
  if (!last || seq !== prefillSeq || expenseName.value !== name) return

  if (!expenseValue.value) expenseValue.value = toAmountInput(last.amount)
  const methodId = last.payment_method.id
  if (
    expensePaymentMethodId.value === null &&
    expensePaymentMethods.value.some((m) => m.id === methodId)
  ) {
    expensePaymentMethodId.value = methodId
  }
  const categoryId = last.category.id
  if (
    expenseCategoryId.value === null &&
    expenseCategories.value.some((c) => c.id === categoryId)
  ) {
    expenseCategoryId.value = categoryId
  }
  if (!expenseTagIds.value.length) {
    const activeTagIds = new Set(expenseTagChoices.value.map((t) => t.id))
    expenseTagIds.value = last.tags.map((t) => t.id).filter((id) => activeTagIds.has(id))
  }
}

function openExpenseNote() {
  expenseNoteOpen.value = true
}

function closeExpenseNote() {
  expenseNoteOpen.value = false
  expenseNote.value = ''
}

async function handleExpenseSubmit() {
  expenseError.value = null

  const name = expenseName.value.trim()
  if (!name) {
    expenseError.value = 'Name is required.'
    return
  }
  const parsedValue = parseAmountInput(expenseValue.value)
  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    expenseError.value = 'Enter a valid amount greater than 0.'
    return
  }
  if (!expenseDate.value) {
    expenseError.value = 'Date is required.'
    return
  }
  if (!expensePaymentMethodId.value) {
    expenseError.value = 'Select a payment method.'
    return
  }
  if (!expenseCategoryId.value) {
    expenseError.value = 'Select a category.'
    return
  }

  expenseSubmitting.value = true
  try {
    await createExpense({
      name,
      amount: parsedValue,
      recorded_on: expenseDate.value,
      note: expenseNote.value.trim() || null,
      payment_method_id: expensePaymentMethodId.value,
      category_id: expenseCategoryId.value,
      tag_ids: expenseTagIds.value,
    })
    expenseSaved.value = true
    expenseName.value = ''
    expenseValue.value = ''
    expensePaymentMethodId.value = null
    expenseCategoryId.value = null
    expenseTagIds.value = []
    closeExpenseNote()
  } catch (err) {
    expenseError.value = err instanceof ApiError ? err.message : 'Could not save this expense.'
  } finally {
    expenseSubmitting.value = false
  }
}

onMounted(ensureExpenseOptionsLoaded)

// La pagina envuelve los forms en KeepAlive: el borrador sobrevive al cambiar
// de tipo, pero el feedback del ultimo envio no debe reaparecer al volver.
onDeactivated(() => {
  expenseSaved.value = false
  expenseError.value = null
})
</script>

<template>
  <BaseCard title="New expense">
    <form class="space-y-5" @submit.prevent="handleExpenseSubmit">
      <!-- Fila 1: name, amount y date, lado a lado y compactas. -->
      <div class="flex flex-wrap items-end gap-6">
        <label class="text-sm">
          <span class="mb-1 block text-muted">Name *</span>
          <ExpenseNameInput
            v-model="expenseName"
            placeholder="e.g. WEEKLY GROCERIES"
            required
            input-class="w-44 rounded-lg border border-subtle bg-surface px-2 py-1.5 text-sm"
            @select="prefillFromLastExpense"
          />
        </label>

        <label class="text-sm">
          <span class="mb-1 block text-muted">Amount (COP) *</span>
          <div
            class="flex w-36 items-center gap-1 rounded-lg border border-subtle bg-surface px-2 py-1.5 text-sm focus-within:border-accent-text/50"
          >
            <span class="text-muted">$</span>
            <input
              :value="expenseValue"
              type="text"
              inputmode="decimal"
              placeholder="25.000"
              required
              class="w-full bg-transparent outline-none"
              @input="onExpenseAmountInput"
            />
          </div>
        </label>

        <label class="text-sm">
          <span class="mb-1 block text-muted">Date *</span>
          <input
            v-model="expenseDate"
            type="date"
            required
            class="w-36 rounded-lg border border-subtle bg-surface px-2 py-1.5 text-sm"
          />
        </label>
      </div>

      <!-- Fila 2: payment method, en su propia fila. -->
      <div class="text-sm">
        <div class="mb-1 flex items-center justify-between gap-2">
          <span class="text-muted">Payment method *</span>
          <NewCatalogLink type="expense" panel="payment-methods" noun="payment method" />
        </div>
        <p v-if="!expensePaymentMethods.length" class="text-xs text-muted">
          No payment methods yet.
        </p>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="method in expensePaymentMethods"
            :key="method.id"
            type="button"
            :title="method.name"
            class="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors"
            :class="
              expensePaymentMethodId === method.id
                ? 'border-accent bg-accent/10 text-accent-text'
                : 'border-subtle text-muted hover:border-accent-text/50'
            "
            @click="expensePaymentMethodId = method.id"
          >
            <span
              class="flex h-5 w-5 items-center justify-center rounded-md"
              :class="financeColorClasses(method.color_key).bg"
            >
              <component
                :is="financeIcon(method.icon_key)"
                class="h-3.5 w-3.5"
                :class="financeColorClasses(method.color_key).text"
              />
            </span>
            {{ method.name }}
          </button>
        </div>
      </div>

      <!-- Fila 3: categoria, siempre en su propia fila (22 opciones no caben con el resto).
           "+ New" va en la linea del titulo: no le quita una celda a la grilla. -->
      <div class="text-sm">
        <div class="mb-2 flex items-center justify-between gap-2">
          <span class="text-muted">Category *</span>
          <NewCatalogLink type="expense" panel="categories" noun="category" />
        </div>
        <p v-if="!expenseCategories.length" class="text-xs text-muted">No categories yet.</p>
        <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-5 md:grid-cols-6">
          <button
            v-for="category in expenseCategories"
            :key="category.id"
            type="button"
            class="flex flex-col items-center gap-1 rounded-lg border p-2 text-center text-xs font-medium transition-colors"
            :class="
              expenseCategoryId === category.id
                ? 'border-accent bg-accent/10 text-accent-text'
                : 'border-subtle text-muted hover:border-accent-text/50'
            "
            @click="expenseCategoryId = category.id"
          >
            <span
              class="flex h-6 w-6 items-center justify-center rounded-md"
              :class="financeColorClasses(category.color_key).bg"
            >
              <component
                :is="financeIcon(category.icon_key)"
                class="h-3.5 w-3.5"
                :class="financeColorClasses(category.color_key).text"
              />
            </span>
            <span class="leading-tight">{{ category.name }}</span>
          </button>
        </div>
      </div>

      <!-- Nota opcional: colapsada por defecto para no ocupar espacio. -->
      <div class="text-sm">
        <button
          v-if="!expenseNoteOpen"
          type="button"
          class="text-xs font-medium text-accent-text hover:underline"
          @click="openExpenseNote"
        >
          + Add note
        </button>
        <div v-else>
          <div class="mb-1 flex items-center justify-between">
            <span class="text-muted">Note (optional)</span>
            <button
              type="button"
              title="Remove note"
              class="rounded-md p-0.5 text-muted hover:bg-surface-hover hover:text-ruby-text"
              @click="closeExpenseNote"
            >
              <X class="h-3.5 w-3.5" />
            </button>
          </div>
          <textarea
            v-model="expenseNote"
            rows="2"
            class="w-full max-w-md rounded-lg border border-subtle bg-surface px-3 py-2 text-sm"
          />
        </div>
      </div>

      <!-- Tags al final: multi-seleccion, con enlace para crear uno nuevo. -->
      <TagPicker v-model="expenseTagIds" :tags="expenseTagChoices" manage-type="expense" />

      <div class="flex items-center gap-3">
        <BaseButton type="submit" :disabled="expenseSubmitting">
          {{ expenseSubmitting ? 'Saving...' : 'Save' }}
        </BaseButton>
        <span v-if="expenseSaved" class="text-sm text-accent-text">Saved.</span>
        <span v-if="expenseError" class="text-sm text-ruby-text">{{ expenseError }}</span>
      </div>
    </form>
  </BaseCard>
</template>
