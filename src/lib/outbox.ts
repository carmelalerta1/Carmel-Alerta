import type { NewIncident } from '../types'

/** Cua de denúncies pendents d'enviar (IndexedDB, perquè la foto és un Blob). */
export interface QueuedReport extends Omit<NewIncident, 'id'> {
  id: string
  userId: string
  queuedAt: string
}

const DB = 'carmel-alerta-outbox'
const STORE = 'reports'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB no disponible'))
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' })
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  } finally {
    db.close()
  }
}

export const outboxAdd = (r: QueuedReport) => tx('readwrite', (s) => s.put(r)).then(() => undefined)
export const outboxRemove = (id: string) => tx('readwrite', (s) => s.delete(id)).then(() => undefined)
export async function outboxList(userId: string): Promise<QueuedReport[]> {
  const all = await tx<QueuedReport[]>('readonly', (s) => s.getAll())
  return all.filter((r) => r.userId === userId).sort((a, b) => a.queuedAt.localeCompare(b.queuedAt))
}

/** Error de xarxa (sense connexió o servidor inabastable), no de validació. */
export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  const m = String((e as { message?: string })?.message ?? e)
  return e instanceof TypeError || /failed to fetch|networkerror|network request failed|load failed|fetch/i.test(m)
}
