import type { AgendaEvent, Incident, Notice, Profile, Redemption, Reward, Status } from '../types'

export type Stored = Omit<Incident, 'supported_by_me'>

export interface DB {
  v?: number
  users: Profile[]
  me: string | null
  incidents: Stored[]
  votes: string[] // `${incidentId}:${userId}`
  redemptions: (Redemption & { user_id: string })[]
  notices: Notice[]
  agenda?: AgendaEvent[]
  /** Historial d'estats (mode demo) */
  events?: { incident_id: string; status: Status; created_at: string }[]
}

export const REWARDS: Reward[] = []

/** Programa oficial publicat per BTV (beteve.cat/agenda/festa-major-carmel-programa). Només hi ha el que consta a la font. */
export const FESTA_NOTICE: Notice = {
  id: 'n-festa-major-2026',
  title: 'Programa de la Festa Major del Carmel 2026 (3–12 de juliol)',
  body: `Del 3 al 12 de juliol de 2026 · Barri del Carmel (Horta-Guinardó)

## Divendres 3
19.30 | Sopar d'amistat (porta el teu àpat) | Plaça del Ranxo
21.00 | Sopar popular | Plaça de Salvador Allende
21.00 | Pregó d'Antonio Novalbos | Escenari Rambla del Carmel
des de les 22.00 | Concerts pel barri | Diversos llocs (consulta el PDF)

## Dissabte 4
10.30 | Passejada i cercavila trabucaire | Mercat del Carmel
18.00 | 10è aniversari de La Karmela Fest | Escenari Rambla del Carmel
20.00 | Bingo musical amb GHATT | Escenari Rambla del Carmel
des de les 22.00 | Concerts pel barri | Diversos llocs (consulta el PDF)
22.30 | Ball popular amb l'Orquestra Aquarium i Grand Band

## Diumenge 5
18.00 | Ballada de sardanes | Plaça de Pastrana
18.30 | Musical «El Cicle sense Fi» | Escenari Rambla del Carmel
22.00 | Concert de Valparaiso | Escenari Rambla del Carmel

## Dilluns 6
18.30 | Espectacle infantil «Un món màgic de somnis» | Escenari Rambla del Carmel
20.30 | 8a edició de «Tú Sí que Vales» (micro obert i escenari) | Escenari Rambla del Carmel

## Dimarts 7
18.30 | Exhibició de ball Far West | Escenari Rambla del Carmel
21.30 | Ball de saló | Escenari Rambla del Carmel

## Dimecres 8
22.30 | DJ Charlie | Escenari Rambla del Carmel

## Dijous 9
21.45 | Concert d'havaneres amb Virrei | Escenari Rambla del Carmel

## Divendres 10
19.00–24.00 | «Bad Candy»: micro obert, DJ, jam session i concerts | Escenari Rambla del Carmel

## Dissabte 11
21.30 | Correfoc amb Diables del Carmel, Fúries del Carmel, Quimera del Carmel, Diablesses de la Verneda i Hipodragona de Terrassa | Plaça d'Haya de la Torre, c. Lluís Marià Vidal i Plaça de Pastrana
22.00 | Concerts, DJ, espectacles i balls | Diversos llocs (consulta el PDF)

## Diumenge 12
10.00–14.00 | 7a Exposició de Vehicles Clàssics | Plaça de Pastrana
23.00 | Espectacle pirotècnic «Mascletada de colors»

Font: BTV Agenda (beteve.cat) i Comissió de la Festa Major del Carmel. El programa complet de concerts és al PDF de la Comissió.`,
  created_at: '2026-12-10T10:00:00.000Z',
}

export function buildSeed(): DB {
  return { v: 2, users: [], me: null, incidents: [], votes: [], redemptions: [], notices: [FESTA_NOTICE] }
}
