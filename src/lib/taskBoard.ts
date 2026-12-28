/**
 * Reglas del tablero de tareas del checklist (sin Vue), comunes al template y
 * a la semana: cada tarea vive en un dia y en una seccion (categoria +
 * importancia), con un orden manual dentro de ella.
 */
import type { Importance } from '@/types/checklist'

export interface BoardTask {
  id: number
  name: string
  importance: Importance
  category_id: number
  day_of_week: number
  position: number
}

export interface TaskDrop {
  taskId: number
  categoryId: number
  importance: Importance
  /** Lugar en la seccion de destino, contado sin la tarea arrastrada. */
  index: number
}

/**
 * Nada enlaza una tarea con sus copias de otros dias: son "la misma" si
 * comparten nombre (mismo criterio que is_same_task en ulm-core).
 */
export function copiesOf<T extends BoardTask>(tasks: readonly T[], name: string): T[] {
  const key = name.trim().toLowerCase()
  return tasks.filter((t) => t.name.trim().toLowerCase() === key)
}

/** Dias (1-7, ordenados y sin repetir) en los que existe la tarea. */
export function daysOf(tasks: readonly BoardTask[], name: string): number[] {
  return [...new Set(copiesOf(tasks, name).map((t) => t.day_of_week))].sort((a, b) => a - b)
}

export function sameDays(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((day) => b.includes(day))
}

/** Tareas de una seccion de un dia, en su orden manual. */
export function sectionTasks<T extends BoardTask>(
  tasks: readonly T[],
  day: number,
  categoryId: number,
  importance: Importance,
): T[] {
  return tasks
    .filter(
      (t) => t.day_of_week === day && t.category_id === categoryId && t.importance === importance,
    )
    .sort((a, b) => a.position - b.position || a.id - b.id)
}

/**
 * Suelta una tarea en una seccion de su mismo dia. Devuelve la lista completa
 * ya actualizada y los ids de la seccion de destino en su nuevo orden, que es
 * lo que se manda a la API. `null` si la tarea no existe o quedo donde estaba.
 */
export function dropTask<T extends BoardTask>(
  tasks: readonly T[],
  drop: TaskDrop,
): { tasks: T[]; order: number[] } | null {
  const task = tasks.find((t) => t.id === drop.taskId)
  if (!task) return null

  const before = sectionTasks(tasks, task.day_of_week, drop.categoryId, drop.importance).map(
    (t) => t.id,
  )
  const order = before.filter((id) => id !== task.id)
  order.splice(drop.index, 0, task.id)
  if (order.length === before.length && order.every((id, i) => id === before[i])) return null

  return {
    order,
    tasks: tasks.map((t) => {
      const position = order.indexOf(t.id)
      if (position === -1) return t
      return { ...t, category_id: drop.categoryId, importance: drop.importance, position }
    }),
  }
}

/** Reemplaza por id las tareas que devolvio la API. */
export function mergeTasks<T extends BoardTask>(tasks: readonly T[], updated: readonly T[]): T[] {
  const byId = new Map(updated.map((t) => [t.id, t]))
  return tasks.map((t) => byId.get(t.id) ?? t)
}
