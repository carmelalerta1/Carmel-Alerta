import { t } from './i18n'

/** Agraïment a qui ha denunciat una incidència quan un moderador la verifica. */
export const thanksTitle = (name?: string) =>
  name ? t('Gràcies, {name}! Hem verificat la teva incidència', { name }) : t('Gràcies! Hem verificat la teva incidència')

export const thanksBody = () =>
  t("Ja és pública al mapa. Gràcies per ajudar a millorar el Carmel: en farem el seguiment fins que es solucioni i t'avisarem de cada pas.")
