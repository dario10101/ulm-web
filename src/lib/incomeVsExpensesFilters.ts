/**
 * Filtros de "Finance analysis -> Income vs expenses". Mas simples que los de
 * cada area (no hay rango ni dia): cada vista usa solo una parte.
 * - month: año obligatorio (default el actual) + tags.
 * - day: año y mes obligatorios (default los actuales) + tags.
 * - year: solo tags (compara todos los años).
 * En las vistas por periodo (month/day/year) tambien se filtra por categorias
 * de gasto y por fuentes/subcategorias de ingreso; cada uno afecta solo a su
 * lado de la comparacion (ver incomeVsExpensesQueries).
 * - tags: año y mes opcionales + un unico tag obligatorio (el pastel compara
 *   ingresos y gastos de ese tag).
 */
import { daysInMonth, type ExpenseFilterQuery } from '@/lib/expenseFilters'
import type { IncomeSummaryParams } from '@/services/incomesApi'

export type IncomeVsExpensesView = 'month' | 'year' | 'day' | 'tags'

export interface IncomeVsExpensesFilters {
  year: number | null
  /** 1-12. Solo con año. */
  month: number | null
  /** Multi-seleccion de las vistas mensual/anual. */
  tagIds: number[]
  /** Tag unico de la vista por tags. Campo aparte para no pisar `tagIds` al alternar vistas. */
  tagId: number | null
  /** Solo gastos. Multi-seleccion; vacio = todas. */
  categoryIds: number[]
  /** Solo ingresos. Multi-seleccion; vacio = todas. */
  sourceIds: number[]
  /** Solo ingresos; de las fuentes elegidas (o de cualquiera si no hay). */
  subcategoryIds: number[]
}

/** Lo que entienden /incomes/summary y /expenses/summary por igual. */
export interface IncomeVsExpensesQuery {
  startDate?: string
  endDate?: string
  tagIds?: number[]
}

export function defaultIncomeVsExpensesFilters(today: Date = new Date()): IncomeVsExpensesFilters {
  return {
    year: today.getFullYear(),
    month: null,
    tagIds: [],
    tagId: null,
    categoryIds: [],
    sourceIds: [],
    subcategoryIds: [],
  }
}

/** Sin año no hay mes (misma jerarquia que los filtros de gastos). */
export function patchIncomeVsExpensesFilters(
  state: IncomeVsExpensesFilters,
  patch: Partial<IncomeVsExpensesFilters>,
): IncomeVsExpensesFilters {
  const next = { ...state, ...patch }
  if (!next.year) next.month = null
  return next
}

/**
 * Ajuste al entrar a una vista: en la mensual el año es obligatorio; en la
 * diaria año y mes (los actuales si faltan); en la de tags debe haber un tag
 * (si no hay, `fallbackTagId`: el primero disponible).
 */
export function filtersForView(
  state: IncomeVsExpensesFilters,
  view: IncomeVsExpensesView,
  fallbackTagId: number | null = null,
  today: Date = new Date(),
): IncomeVsExpensesFilters {
  if (view === 'tags' && state.tagId === null && fallbackTagId !== null) {
    return { ...state, tagId: fallbackTagId }
  }
  if (view === 'month') {
    return patchIncomeVsExpensesFilters(state, {
      year: state.year ?? today.getFullYear(),
      month: null,
    })
  }
  if (view === 'day') {
    return patchIncomeVsExpensesFilters(state, {
      year: state.year ?? today.getFullYear(),
      month: state.year && state.month ? state.month : today.getMonth() + 1,
    })
  }
  return state
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** Traduce solo los filtros que aplican a la vista (los demas se ignoran, no se borran). */
export function incomeVsExpensesQuery(
  state: IncomeVsExpensesFilters,
  view: IncomeVsExpensesView,
): IncomeVsExpensesQuery {
  const tagIds =
    view === 'tags'
      ? state.tagId === null
        ? undefined
        : [state.tagId]
      : state.tagIds.length
        ? state.tagIds
        : undefined
  if (view === 'year' || !state.year) return { tagIds }
  const { year, month } = state
  if (view === 'month' || !month) {
    return { startDate: `${year}-01-01`, endDate: `${year}-12-31`, tagIds }
  }
  return {
    startDate: `${year}-${pad(month)}-01`,
    endDate: `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`,
    tagIds,
  }
}

/** Vistas en las que aplican los filtros de categoria / fuente / subcategoria. */
export function hasCatalogFilters(view: IncomeVsExpensesView): boolean {
  return view !== 'tags'
}

/**
 * Consultas de cada lado: la parte comun (fecha, tags) + lo propio de cada
 * area. Una categoria de gasto no filtra ingresos, ni una fuente los gastos.
 */
export function incomeVsExpensesQueries(
  state: IncomeVsExpensesFilters,
  view: IncomeVsExpensesView,
): { income: IncomeSummaryParams; expenses: ExpenseFilterQuery } {
  const shared = incomeVsExpensesQuery(state, view)
  if (!hasCatalogFilters(view)) return { income: shared, expenses: shared }
  const income: IncomeSummaryParams = { ...shared }
  if (state.sourceIds.length) income.sourceIds = state.sourceIds
  if (state.subcategoryIds.length) income.subcategoryIds = state.subcategoryIds
  const expenses: ExpenseFilterQuery = { ...shared }
  if (state.categoryIds.length) expenses.categoryIds = state.categoryIds
  return { income, expenses }
}
