import { ref, watch, type Ref } from 'vue'

const STORAGE_PREFIX = 'ulm.pageSize.'

/** Tamanos de pagina que ofrece la UI. 200 = tope del backend (page_size le=200). */
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 10

/**
 * Registros por pagina de una lista, recordado por navegador (como
 * useCollapsed). Un valor guardado que ya no este entre las opciones vuelve
 * al default.
 */
export function usePageSize(key: string): Ref<number> {
  const storageKey = STORAGE_PREFIX + key
  const pageSize = ref(read(storageKey) ?? DEFAULT_PAGE_SIZE)
  watch(pageSize, (value) => {
    try {
      localStorage.setItem(storageKey, String(value))
    } catch {
      // Sin persistencia.
    }
  })
  return pageSize
}

function read(storageKey: string): number | null {
  try {
    const value = Number(localStorage.getItem(storageKey))
    return (PAGE_SIZE_OPTIONS as readonly number[]).includes(value) ? value : null
  } catch {
    return null
  }
}
