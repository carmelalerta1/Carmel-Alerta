import type { Incident, Notice, Profile, Redemption, Reward } from '../types'

export type Stored = Omit<Incident, 'supported_by_me'>

export interface DB {
  v?: number
  users: Profile[]
  me: string | null
  incidents: Stored[]
  votes: string[] // `${incidentId}:${userId}`
  redemptions: (Redemption & { user_id: string })[]
  notices: Notice[]
}

export const REWARDS: Reward[] = []

/** Programa oficial publicat per BTV (beteve.cat/agenda/festa-major-carmel-programa). Només hi ha el que consta a la font. */
export const FESTA_NOTICE: Notice = {
  id: 'n-festa-major-2026',
  title: 'Programa de la Festa Major del Carmel 2026 (3–12 de juliol)',
  body: [
    'Divendres 3 · 19.30 Sopar d\'amistat (porta el teu àpat), Plaça del Ranxo · 21.00 Sopar popular, Plaça de Salvador Allende · 21.00 Pregó d\'Antonio Novalbos, escenari de la Rambla del Carmel · Des de les 22.00 concerts pel barri.',
    'Dissabte 4 · 10.30 Passejada i cercavila trabucaire, Mercat del Carmel · 18.00 10è aniversari de La Karmela Fest, Rambla del Carmel · 20.00 Bingo musical amb GHATT, Rambla del Carmel · Des de les 22.00 concerts pel barri · 22.30 Ball popular amb l\'Orquestra Aquarium i Grand Band.',
    'Diumenge 5 · 18.00 Ballada de sardanes, Plaça de Pastrana · 18.30 Musical «El Cicle sense Fi», Rambla del Carmel · 22.00 Concert de Valparaiso, Rambla del Carmel.',
    'Dilluns 6 · 18.30 Espectacle infantil «Un món màgic de somnis», Rambla del Carmel · 20.30 8a edició de «Tú Sí que Vales», Rambla del Carmel.',
    'Dimarts 7 · 18.30 Exhibició de ball Far West, Rambla del Carmel · 21.30 Ball de saló, Rambla del Carmel.',
    'Dimecres 8 · 22.30 DJ Charlie, Rambla del Carmel.',
    'Dijous 9 · 21.45 Concert d\'havaneres amb Virrei, Rambla del Carmel.',
    'Divendres 10 · De 19.00 a mitjanit «Bad Candy» (micro obert, DJ, jam session i concerts), Rambla del Carmel.',
    'Dissabte 11 · 21.30 Correfoc amb Diables del Carmel, Fúries del Carmel, Quimera del Carmel, Diablesses de la Verneda i Hipodragona de Terrassa. Recorregut: Plaça d\'Haya de la Torre, carrer de Lluís Marià Vidal i Plaça de Pastrana · 22.00 Concerts, DJ, espectacles i balls pel barri.',
    'Diumenge 12 · De 10.00 a 14.00 7a Exposició de Vehicles Clàssics, Plaça de Pastrana · 23.00 Espectacle pirotècnic «Mascletada de colors».',
    'Font: BTV Agenda (beteve.cat) i Comissió de la Festa Major del Carmel. El programa complet de concerts és al PDF de la Comissió.',
  ].join('\n\n'),
  created_at: '2026-12-10T10:00:00.000Z',
}

export function buildSeed(): DB {
  return { v: 2, users: [], me: null, incidents: [], votes: [], redemptions: [], notices: [FESTA_NOTICE] }
}
