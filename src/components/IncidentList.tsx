import { catById } from '../lib/categories'
import { distanceM, shortDistance } from '../lib/geo'
import { t } from '../lib/i18n'
import { incidentTitle, timeAgo } from '../lib/util'
import type { Incident, LatLng } from '../types'
import Icon from './Icon'
import StatusBadge from './StatusBadge'

interface Props {
  items: Incident[]
  selectedId: string | null
  onSelect: (id: string) => void
  position: LatLng | null
  following: Set<string>
  empty: string
}

/** Llista d'incidències: barra lateral a l'escriptori i vista de llista al mòbil (també serveix de alternativa al mapa). */
export default function IncidentList({ items, selectedId, onSelect, position, following, empty }: Props) {
  if (items.length === 0) return <p className="p-5 text-body-md text-on-surface-variant">{empty}</p>
  return (
    <ul className="divide-y divide-outline-variant/30">
      {items.map((i) => {
        const c = catById(i.category)
        return (
          <li key={i.id}>
            <button
              onClick={() => onSelect(i.id)}
              aria-current={i.id === selectedId ? 'true' : undefined}
              className={`flex w-full items-start gap-3 px-5 py-3 text-left transition-colors ${
                i.id === selectedId ? 'bg-primary-fixed/40' : 'hover:bg-surface-container-low'
              }`}
            >
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high">
                <Icon name={c.icon} fill className={c.chipIcon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="block min-w-0 flex-1 truncate font-label-lg text-label-lg">{incidentTitle(i.description, c.label)}</span>
                  {following.has(i.id) && <Icon name="notifications_active" fill className="!text-[16px] text-primary" />}
                </span>
                <span className="block truncate text-body-sm text-on-surface-variant">{i.address || c.label}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <StatusBadge status={i.status} short />
                  <span className="font-caption text-caption text-on-surface-variant">
                    {i.supports === 1 ? t('1 suport') : t('{n} suports', { n: i.supports })} · {timeAgo(i.created_at)}
                    {position ? ` · ${shortDistance(distanceM(position, i))}` : ''}
                  </span>
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
