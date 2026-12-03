import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ExpenseNameInput from '../src/components/expenses/ExpenseNameInput.vue'
import * as api from '../src/services/expensesApi'

vi.mock('@/services/expensesApi', () => ({ suggestExpenseNames: vi.fn() }))

function mountInput() {
  return mount(ExpenseNameInput, {
    props: {
      modelValue: '',
      'onUpdate:modelValue': (value: string) => wrapper.setProps({ modelValue: value }),
    },
  })
}
let wrapper: ReturnType<typeof mountInput>

async function type(value: string) {
  await wrapper.get('input').setValue(value)
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('ExpenseNameInput', () => {
  it('sugiere nombres usados (en mayusculas) y al elegir uno lo confirma', async () => {
    vi.mocked(api.suggestExpenseNames).mockResolvedValue(['UBER', 'UBER EATS'])
    wrapper = mountInput()

    await type('ub')

    expect(api.suggestExpenseNames).toHaveBeenCalledTimes(1)
    expect(api.suggestExpenseNames).toHaveBeenCalledWith('UB')
    const options = wrapper.findAll('[role="option"]')
    expect(options.map((o) => o.text())).toEqual(['UBER', 'UBER EATS'])

    await options[1].trigger('mousedown')
    expect(wrapper.props('modelValue')).toBe('UBER EATS')
    expect(wrapper.emitted('commit')).toEqual([['UBER EATS']])
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('si la API de sugerencias falla, el input sigue funcionando sin errores', async () => {
    vi.mocked(api.suggestExpenseNames).mockRejectedValue(new Error('down'))
    wrapper = mountInput()

    await type('mercado')

    expect(wrapper.props('modelValue')).toBe('MERCADO')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })
})
