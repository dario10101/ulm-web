/**
 * Directiva `v-sortable-tasks`: arrastrar tareas entre las secciones de un dia
 * (mouse y tactil, con SortableJS).
 *
 * SortableJS mueve los nodos del DOM por su cuenta y Vue no se entera, asi que
 * al soltar se devuelve el nodo a su lugar original y solo se avisa el
 * movimiento: quien usa la directiva cambia sus datos y Vue redibuja.
 *
 * Cada `<li data-task-id>` necesita un `[data-drag-handle]` para agarrarlo.
 */
import Sortable from 'sortablejs'
import type { ObjectDirective } from 'vue'

import type { TaskDrop } from '@/lib/taskBoard'
import type { Importance } from '@/types/checklist'

export interface SortableTasksOptions {
  categoryId: number
  importance: Importance
  disabled: boolean
  onDrop: (drop: TaskDrop) => void
}

interface SortableElement extends HTMLElement {
  _sortable?: Sortable
  _sortableOptions?: SortableTasksOptions
}

export const vSortableTasks: ObjectDirective<SortableElement, SortableTasksOptions> = {
  mounted(el, { value }) {
    el._sortableOptions = value
    // Vecino original del nodo. Se guarda al agarrarlo, antes de que SortableJS
    // toque la lista; un indice no sirve porque Vue deja nodos ancla en medio.
    let nextSibling: Node | null = null

    el._sortable = new Sortable(el, {
      group: 'tasks',
      draggable: 'li',
      handle: '[data-drag-handle]',
      animation: 150,
      ghostClass: 'opacity-40',
      disabled: value.disabled,
      onChoose: ({ item }) => {
        nextSibling = item.nextSibling
      },
      onEnd: ({ item, from, to, newDraggableIndex }) => {
        from.insertBefore(item, nextSibling)
        const target = (to as SortableElement)._sortableOptions
        if (!target || newDraggableIndex === undefined) return
        target.onDrop({
          taskId: Number(item.dataset.taskId),
          categoryId: target.categoryId,
          importance: target.importance,
          index: newDraggableIndex,
        })
      },
    })
  },
  updated(el, { value }) {
    el._sortableOptions = value
    el._sortable?.option('disabled', value.disabled)
  },
  beforeUnmount(el) {
    el._sortable?.destroy()
    delete el._sortable
  },
}
