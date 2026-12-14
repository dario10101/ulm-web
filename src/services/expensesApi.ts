import { deleteJson, getJson, postJson, putJson } from '@/lib/http'
import type { ExpenseFilterQuery } from '@/lib/expenseFilters'
import type {
  Expense,
  ExpenseCreatePayload,
  ExpenseGroupBy,
  ExpenseOptions,
  ExpensePage,
  ExpenseSummary,
} from '@/types/expense'

export function getExpenseOptions(): Promise<ExpenseOptions> {
  return getJson<ExpenseOptions>('/expenses/options')
}

export function createExpense(payload: ExpenseCreatePayload): Promise<Expense> {
  return postJson<Expense>('/expenses/', payload)
}

export function updateExpense(id: number, payload: ExpenseCreatePayload): Promise<Expense> {
  return putJson<Expense>(`/expenses/${id}`, payload)
}

/** Devuelve 404 si el registro no existe o no es del usuario. */
export function deleteExpense(id: number): Promise<void> {
  return deleteJson<void>(`/expenses/${id}`)
}

export interface ListExpensesParams extends ExpenseFilterQuery {
  page?: number
  pageSize?: number
}

function filterSearchParams(params: ExpenseFilterQuery): URLSearchParams {
  const query = new URLSearchParams()
  if (params.startDate) query.set('start_date', params.startDate)
  if (params.endDate) query.set('end_date', params.endDate)
  for (const id of params.categoryIds ?? []) query.append('category_ids', String(id))
  for (const id of params.paymentMethodIds ?? []) query.append('payment_method_ids', String(id))
  for (const tagId of params.tagIds ?? []) query.append('tag_ids', String(tagId))
  if (params.minAmount != null) query.set('min_amount', String(params.minAmount))
  if (params.maxAmount != null) query.set('max_amount', String(params.maxAmount))
  if (params.name) query.set('name', params.name)
  return query
}

export function listExpenses(params: ListExpensesParams = {}): Promise<ExpensePage> {
  const query = filterSearchParams(params)
  query.set('page', String(params.page ?? 1))
  query.set('page_size', String(params.pageSize ?? 10))

  return getJson<ExpensePage>(`/expenses/?${query.toString()}`)
}

/** Nombres ya usados que empiezan por `prefix` (autocompletado). */
export function suggestExpenseNames(prefix: string, limit = 8): Promise<string[]> {
  const query = new URLSearchParams({ q: prefix, limit: String(limit) })
  return getJson<string[]>(`/expenses/names?${query.toString()}`)
}

/** Ultimo gasto con ese nombre exacto (sin distinguir mayusculas), o null.
 * Reusa el listado: el filtro `name` es exacto y ordena del mas reciente al
 * mas viejo, asi que basta con la primera fila. */
export async function getLastExpenseByName(name: string): Promise<Expense | null> {
  const page = await listExpenses({ name, pageSize: 1 })
  return page.items[0] ?? null
}

/** Mismos filtros que el listado, agregados por `groupBy` (para graficos). */
export function summarizeExpenses(
  groupBy: ExpenseGroupBy,
  params: ExpenseFilterQuery = {},
): Promise<ExpenseSummary> {
  const query = filterSearchParams(params)
  query.set('group_by', groupBy)
  return getJson<ExpenseSummary>(`/expenses/summary?${query.toString()}`)
}
