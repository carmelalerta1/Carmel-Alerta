import { t } from '../lib/i18n'

export const NAV_TABS = [
  { to: '/', get label() { return t('Inici') }, icon: 'home', end: true, center: false },
  { to: '/mapa', get label() { return t('Mapa') }, icon: 'map', end: false, center: false },
  { to: '/reportar', get label() { return t('Reportar') }, icon: 'add_a_photo', end: false, center: true },
  { to: '/guia', get label() { return t('Guia') }, icon: 'explore', end: false, center: false },
  { to: '/noticies', get label() { return t('Notícies') }, icon: 'newspaper', end: false, center: false },
]
