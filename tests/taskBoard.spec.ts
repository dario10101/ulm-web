import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import TaskDaysPicker from '../src/components/checklists/TaskDaysPicker.vue'
import { daysOf, dropTask, sameDays, sectionTasks, type BoardTask } from '../src/lib/taskBoard'

function task(id: number, overrides: Partial<BoardTask> = {}): BoardTask {
  return {
    id,
    name: `Task ${id}`,
    importance: 'HIGH',
    category_id: 1,
    day_of_week: 1,
    position: id,
    ...overrides,
  }
}

describe('sectionTasks', () => {
  it('ordena por posicion y desempata por id', () => {
    const tasks = [task(3, { position: 0 }), task(2, { position: 0 }), task(1, { position: 5 })]
    expect(sectionTasks(tasks, 1, 1, 'HIGH').map((t) => t.id)).toEqual([2, 3, 1])
  })
})

describe('dropTask', () => {
  const tasks = [
    task(1),
    task(2),
    task(3),
    task(4, { category_id: 2, importance: 'STANDARD' }),
    task(5, { day_of_week: 2 }),
  ]

  it('reordena dentro de la seccion', () => {
    const drop = { taskId: 1, categoryId: 1, importance: 'HIGH' as const, index: 2 }
    expect(dropTask(tasks, drop)?.order).toEqual([2, 3, 1])
  })

  it('mueve a otra categoria e importancia sin tocar las demas tareas', () => {
    const drop = { taskId: 2, categoryId: 2, importance: 'STANDARD' as const, index: 0 }
    const result = dropTask(tasks, drop)!
    expect(result.order).toEqual([2, 4])
    expect(result.tasks.find((t) => t.id === 2)).toMatchObject({
      category_id: 2,
      importance: 'STANDARD',
      position: 0,
    })
    expect(result.tasks.find((t) => t.id === 5)).toBe(tasks[4])
  })

  it('soltar en el mismo lugar no hace nada', () => {
    const drop = { taskId: 2, categoryId: 1, importance: 'HIGH' as const, index: 1 }
    expect(dropTask(tasks, drop)).toBeNull()
  })
})

describe('daysOf', () => {
  it('compara por nombre, sin mayusculas ni categoria', () => {
    const tasks = [
      task(1, { name: 'Gym', day_of_week: 3 }),
      task(2, { name: ' gym', day_of_week: 1, category_id: 9 }),
      task(3, { name: 'Gym AM', day_of_week: 2 }),
    ]
    expect(daysOf(tasks, 'GYM')).toEqual([1, 3])
  })

  it('sameDays ignora el orden', () => {
    expect(sameDays([1, 3], [3, 1])).toBe(true)
    expect(sameDays([1], [1, 3])).toBe(false)
  })
})

describe('TaskDaysPicker', () => {
  it('alterna con un click y respeta los dias bloqueados', async () => {
    const wrapper = mount(TaskDaysPicker, {
      props: {
        modelValue: [1, 2],
        options: [
          { value: 1, label: 'Mon' },
          { value: 2, label: 'Tue', lockedReason: 'Already marked on this day' },
          { value: 3, label: 'Wed' },
        ],
      },
    })
    const [mon, tue, wed] = wrapper.findAll('button')
    expect(tue.attributes('disabled')).toBeDefined()

    await wed.trigger('click')
    await mon.trigger('click')
    await tue.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[[1, 2, 3]], [[2, 3]]])
  })
})
