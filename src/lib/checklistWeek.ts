/**
 * Reglas de dias de una semana de checklist (sin Vue). La semana puede empezar
 * en cualquier dia y durar de 1 a 7 dias; los dias son 1=Lunes...7=Domingo.
 */
import { addDays, formatIsoDate, isoWeekday, parseIsoDate } from '@/lib/date'

export interface WeekRangeLike {
  first_day: string
  last_day: string
}

/** Fecha ISO de un dia de la semana, por desplazamiento desde first_day. */
export function weekDayDate(week: WeekRangeLike, dayValue: number): string {
  const first = parseIsoDate(week.first_day)
  const offset = (dayValue - isoWeekday(first) + 7) % 7
  return formatIsoDate(addDays(first, offset))
}

/**
 * Dia con el que abre la pagina: hoy si cae dentro de la semana; si la semana
 * ya vencio (no se cerro a tiempo), su ultimo dia; si aun no empieza, el primero.
 */
export function defaultActiveDay(week: WeekRangeLike | null, today: string): number {
  if (!week) return isoWeekday(parseIsoDate(today))
  if (today > week.last_day) return isoWeekday(parseIsoDate(week.last_day))
  if (today < week.first_day) return isoWeekday(parseIsoDate(week.first_day))
  return isoWeekday(parseIsoDate(today))
}

/**
 * Si la pestana de un dia con tareas pendientes debe marcarse: los dias ya
 * pasados siempre; desde el ultimo dia de la semana (momento de cerrarla)
 * todos, hoy incluido. Los dias futuros no: tener pendientes ahi es lo normal.
 * Un dia fuera del rango de una semana corta nunca se marca.
 */
export function warnPendingOn(week: WeekRangeLike, dayValue: number, today: string): boolean {
  const date = weekDayDate(week, dayValue)
  if (date > week.last_day) return false
  return date < today || today >= week.last_day
}
