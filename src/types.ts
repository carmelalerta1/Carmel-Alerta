export type CategoryId =
  | 'mobiliari' | 'voreres' | 'neteja' | 'enllumenat'
  | 'barreres' | 'transit' | 'obres' | 'verd'

export type Status = 'pending' | 'verified' | 'communicated' | 'in_progress' | 'solved' | 'rejected'

export type LatLng = { lat: number; lng: number }

export interface Profile {
  id: string
  username: string
  points: number
  lifetime_points: number
  is_moderator: boolean
  strikes: number
  suspended_until: string | null
  created_at: string
}

export interface Incident {
  id: string
  category: CategoryId
  description: string
  address: string
  lat: number
  lng: number
  photo_url: string | null
  status: Status
  author_id: string
  author_name: string
  supports: number
  supported_by_me: boolean
  reject_reason: string | null
  /** Referència que l'Ajuntament dóna en rebre l'avís (la desa un moderador) */
  official_ref?: string | null
  demo?: boolean
  created_at: string
  updated_at: string
}

/** Moment en què una incidència va passar a un estat públic */
export interface IncidentEvent {
  incident_id: string
  status: Status
  created_at: string
}

export interface NewIncident {
  /** Identificador generat al client (evita duplicats en reintentar l'enviament) */
  id?: string
  category: CategoryId
  description: string
  address: string
  lat: number
  lng: number
  photo: Blob | null
}

export interface Reward {
  id: string
  shop: string
  title: string
  cost: number
  category: string
  address: string
  open_until: string | null
}

export interface Redemption {
  id: string
  reward_id: string
  shop: string
  title: string
  cost: number
  code: string
  created_at: string
}

/** Activitat de l'agenda del barri */
export interface AgendaEvent {
  id: string
  title: string
  description?: string | null
  starts_at: string
  ends_at?: string | null
  place?: string | null
  address?: string | null
  category: 'festa' | 'cultura' | 'esport' | 'mercat' | 'infantil' | 'comunitat' | 'altres'
  url?: string | null
  created_at: string
}

export type AgendaInput = Omit<AgendaEvent, 'id' | 'created_at'> & { id?: string }

export interface Notice {
  id: string
  title: string
  body: string
  image_url?: string | null
  created_at: string
}

/** Imagen de un aviso al guardar: un archivo nuevo, 'remove' para quitarla, o nada para dejarla como está. */
export type NoticeImage = Blob | 'remove' | undefined

export type ModAction = 'verify' | 'reject' | 'reject_fake' | 'set_status'
