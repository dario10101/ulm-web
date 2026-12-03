import { describe, expect, it } from 'vitest'

import { defaultActiveDay, warnPendingOn, weekDayDate } from '@/lib/checklistWeek'

// Semana de miercoles 2026-09-02 a martes 2026-09-08.
const WEEK = { first_day: '2026-09-02', last_day: '2026-09-08' }

describe('checklistWeek', () => {
  it('ubica cada dia (1-7) dentro de una semana que no empieza en lunes', () => {
    expect(weekDayDate(WEEK, 3)).toBe('2026-09-02') // miercoles = primer dia
    expect(weekDayDate(WEEK, 1)).toBe('2026-09-07') // lunes = sexto dia
    expect(weekDayDate(WEEK, 2)).toBe('2026-09-08')
  })

  it('abre en hoy, en el ultimo dia si la semana vencio, o en el primero si no empieza', () => {
    expect(defaultActiveDay(WEEK, '2026-09-04')).toBe(5) // viernes
    expect(defaultActiveDay(WEEK, '2026-09-11')).toBe(2) // vencida -> martes (last_day)
    expect(defaultActiveDay(WEEK, '2026-09-01')).toBe(3) // aun no empieza -> miercoles
    expect(defaultActiveDay(null, '2026-09-04')).toBe(5)
  })

  it('marca pendientes solo en dias pasados; desde el ultimo dia, todos', () => {
    expect(warnPendingOn(WEEK, 3, '2026-09-04')).toBe(true) // ayer de ayer
    expect(warnPendingOn(WEEK, 5, '2026-09-04')).toBe(false) // hoy, a mitad de semana
    expect(warnPendingOn(WEEK, 6, '2026-09-04')).toBe(false) // futuro
    expect(warnPendingOn(WEEK, 2, '2026-09-08')).toBe(true) // hoy es el ultimo dia
    expect(warnPendingOn(WEEK, 2, '2026-09-20')).toBe(true) // semana vencida
  })

  it('en una semana corta no marca dias fuera del rango', () => {
    const short = { first_day: '2026-09-02', last_day: '2026-09-04' } // mie-vie
    expect(warnPendingOn(short, 1, '2026-09-20')).toBe(false) // lunes no existe en la semana
  })
})
