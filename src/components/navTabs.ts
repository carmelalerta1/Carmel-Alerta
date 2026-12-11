import { t } from '../lib/i18n'

export const NAV_TABS = [
  { to: '/', get label() { return t('Mapa') }, icon: 'map', end: true, center: false },
  { to: '/guia', get label() { return t('Guia') }, icon: 'explore', end: false, center: false },
  { to: '/reportar', get label() { return t('Reportar') }, icon: 'add_a_photo', end: false, center: true },
  { to: '/comerc', get label() { return t('Comerç') }, icon: 'storefront', end: false, center: false },
  { to: '/noticies', get label() { return t('Notícies') }, icon: 'newspaper', end: false, center: false },
]
