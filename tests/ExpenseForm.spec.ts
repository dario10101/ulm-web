import { config, flushPromises, mount } from '@vue/test-utils'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { Expense, ExpenseOptions } from '../src/types/expense'

// Los enlaces "New" (catalogos y tags) apuntan a la ruta de parametros con
// la ruta actual en ?from=: el form necesita un router, como en la app.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    {
      path: '/admin/records/:type/:panel',
      name: 'admin-record-params',
      component: { render: () => null },
    },
    { path: '/:pathMatch(.*)*', component: { render: () => null } },
  ],
})
beforeAll(() => {
  config.global.plugins.push(router)
})
afterAll(() => {
  config.global.plugins.splice(config.global.plugins.indexOf(router), 1)
})

vi.mock('@/services/expensesApi', () => ({
  getExpenseOptions: vi.fn(),
  createExpense: vi.fn(),
  suggestExpenseNames: vi.fn(),
  getLastExpenseByName: vi.fn(),
}))

const enabled = 'ENABLED' as const
const OPTIONS: ExpenseOptions = {
  categories: [{ id: 1, name: 'TRANSPORTE', icon_key: 'car', color_key: 'blue', status: enabled }],
  payment_methods: [
    { id: 10, name: 'NEQUI', icon_key: 'wallet', color_key: 'violet', status: enabled },
  ],
  tags: [{ id: 100, name: 'TRABAJO', color_key: 'amber', status: enabled }],
}

function lastExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 7,
    user_id: 1,
    name: 'UBER',
    amount: 18500,
    recorded_on: '2026-12-01',
    note: null,
    category: OPTIONS.categories[0],
    payment_method: OPTIONS.payment_methods[0],
    tags: [OPTIONS.tags[0]],
    created_at: '2026-12-01T00:00:00Z',
    updated_at: null,
    ...overrides,
  }
}

// El cache de opciones vive a nivel de modulo: se reimporta en cada test.
async function load(last: Expense | null) {
  vi.resetModules()
  const api = await import('@/services/expensesApi')
  vi.mocked(api.getExpenseOptions).mockResolvedValue(structuredClone(OPTIONS))
  vi.mocked(api.suggestExpenseNames).mockResolvedValue(['UBER'])
  vi.mocked(api.getLastExpenseByName).mockResolvedValue(last)
  vi.mocked(api.createExpense).mockResolvedValue(lastExpense())
  const { default: ExpenseForm } = await import('../src/components/quick-add/ExpenseForm.vue')
  const wrapper = mount(ExpenseForm)
  await flushPromises()
  return { api, wrapper }
}

async function pickSuggestion(wrapper: Awaited<ReturnType<typeof load>>['wrapper']) {
  await wrapper.get('input[role="combobox"]').setValue('ub')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()
  await wrapper.get('[role="option"]').trigger('mousedown')
  await flushPromises()
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('ExpenseForm: prellenado al elegir un nombre sugerido', () => {
  it('llena monto, metodo, categoria y tags con el ultimo gasto de ese nombre', async () => {
    const { api, wrapper } = await load(lastExpense())

    await pickSuggestion(wrapper)
    expect(api.getLastExpenseByName).toHaveBeenCalledWith('UBER')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'UBER',
        amount: 18500,
        payment_method_id: 10,
        category_id: 1,
        tag_ids: [100],
      }),
    )
  })

  it('no pisa lo que el usuario ya lleno ni usa catalogos archivados', async () => {
    const archived = {
      id: 99,
      name: 'VIEJA',
      icon_key: 'x',
      color_key: 'red',
      status: 'DISABLED' as const,
    }
    const { api, wrapper } = await load(lastExpense({ category: archived }))

    const amount = wrapper.get('input[inputmode="decimal"]')
    await amount.setValue('20000')
    await pickSuggestion(wrapper)

    expect((amount.element as HTMLInputElement).value).toBe('20.000')
    // La categoria del ultimo gasto esta archivada: queda sin elegir.
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.createExpense).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Select a category.')
  })
})
