import { useCallback, useEffect, useState } from 'react'
import type { Api } from '../data/api'
import type { AgendaEvent } from '../types'
import { readAgendaCache, writeAgendaCache } from './agenda'

/** Carrega l'agenda; mostra la darrera còpia guardada mentre arriba (o si no hi ha connexió). */
export function useAgenda(api: Api) {
  const [events, setEvents] = useState<AgendaEvent[]>(() => readAgendaCache())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const reload = useCallback(async () => {
    try {
      const l = await api.listAgenda()
      setEvents(l)
      writeAgendaCache(l)
      setError(false)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { reload() }, [reload])
  return { events, loading, error, reload }
}
