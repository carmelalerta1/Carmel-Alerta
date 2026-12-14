import { Link } from 'react-router-dom'
import { t } from '../lib/i18n'
import Icon from '../components/Icon'

// Només enllaços verificats a webs oficials. No es donen horaris ni adreces no confirmades.
const L = {
  metroL5: 'https://www.tmb.cat/ca/barcelona/metro/-/lineametro/L5',
  citaOac: 'https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/tramit/20100001515',
  seu: 'https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/',
  oacInfo: 'https://ajuntament.barcelona.cat/ca/canals-de-comunicacio-ciutadana/presencials/oficines-datencio-ciutadana-oac',
  volant: 'https://barcelona.cat/internationalwelcome/en/volantes-de-convivencia-y-de-residencia-del-padron-de-barcelona',
  bulky: 'https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/tramit/19980000438',
  padro: 'https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/search-result?keyword=Empadronament',
  mobilitat: 'https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/search-result?keyword=&topics=1800%2C1801%2C1802%2C1803%2C1804%2C1805%2C1806%2C1807%2C1808%2C1809%2C1810',
  temes: 'https://seuelectronica.ajuntament.barcelona.cat/APPS/portaltramits/ca/tramitables/default.html',
  bunkers: 'https://www.openstreetmap.org/search?query=B%C3%BAnquers%20del%20Carmel%2C%20Barcelona',
  carmelStation: 'https://www.openstreetmap.org/search?query=Estaci%C3%B3%20del%20Carmel%20metro%2C%20Barcelona',
}

const card = 'rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]'

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="flex min-h-[48px] items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-2 font-label-md text-label-md text-secondary">
      <span>{children}</span>
      <Icon name="open_in_new" className="!text-[18px]" />
    </a>
  )
}

export default function ArrivePage() {
  const lines = ['19', '22', '24', '87', '102', '112', '119', '129', '185', 'H2', 'V19', 'V21', 'V23', 'V25']
  return (
    <div className="flex flex-col gap-5 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <Link to="/guia" className="mb-2 inline-flex items-center gap-1 font-label-md text-label-md text-secondary">
          <Icon name="arrow_back" className="!text-[18px]" /> {t('Guia del barri')}
        </Link>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Com arribar-hi i tràmits')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {t('Transport públic al Carmel i enllaços directes als tràmits més habituals, sempre a webs oficials.')}
        </p>
      </div>

      <section aria-labelledby="a-metro" className={card}>
        <h2 id="a-metro" className="font-headline-md text-headline-md">{t('Metro i autobús')}</h2>
        <p className="mt-2 text-body-md">{t("L'estació d'El Carmel és de la línia L5 (blava).")}</p>
        <p className="mt-3 font-label-md text-label-md text-on-surface-variant">{t("Línies d'autobús que passen a prop de l'estació")}</p>
        <ul className="mt-2 flex flex-wrap gap-2" aria-label={t("Línies d'autobús")}>
          {lines.map((l) => (
            <li key={l} className="rounded-md bg-primary-fixed px-2.5 py-1 font-label-md text-label-md text-primary">{l}</li>
          ))}
        </ul>
        <p className="mt-2 text-body-sm text-on-surface-variant">{t('Recorreguts i horaris: consulta-ho a TMB abans de sortir, poden canviar.')}</p>
        <div className="mt-3 flex flex-col gap-2">
          <Ext href={L.metroL5}>{t('Línia L5 a TMB')}</Ext>
          <Ext href={L.carmelStation}>{t("Veure l'estació al mapa")}</Ext>
        </div>
      </section>

      <section aria-labelledby="a-bunk" className={card}>
        <h2 id="a-bunk" className="font-headline-md text-headline-md">{t('Búnquers del Carmel')}</h2>
        <p className="mt-2 text-body-md">
          {t("Segons guies turístiques (no oficials), la manera més còmoda és baixar a Alfons X (L4) i pujar a peu, o agafar el bus V17 i caminar uns 10 minuts. També s'esmenten les línies 24 i 119.")}
        </p>
        <ul className="mt-2 list-disc pl-5 text-body-sm text-on-surface-variant">
          <li>{t('Arriba amb prou temps abans de la posta de sol.')}</li>
          <li>{t("No s'hi pot estar de nit. Respecta el veïnat: sense soroll, alcohol ni deixalles.")}</li>
          <li>{t("Comprova l'horari i les restriccions abans d'anar-hi: els horaris que circulen no són coherents.")}</li>
        </ul>
        <div className="mt-3"><Ext href={L.bunkers}>{t('Veure als mapes')}</Ext></div>
      </section>

      <section aria-labelledby="a-tram" className={card}>
        <h2 id="a-tram" className="font-headline-md text-headline-md">{t('Tràmits habituals')}</h2>
        <p className="mt-2 text-body-sm text-on-surface-variant">
          {t("Els tràmits presencials a l'Ajuntament es fan amb cita prèvia. Telèfon d'informació: 010.")}
        </p>
        <div className="mt-3 flex flex-col gap-2">
          <Ext href={L.citaOac}>{t("Cita prèvia a l'Oficina d'Atenció Ciutadana")}</Ext>
          <Ext href={L.volant}>{t('Volant i certificat de padró')}</Ext>
          <Ext href={L.padro}>{t('Empadronament')}</Ext>
          <Ext href={L.mobilitat}>{t('Mobilitat i transports')}</Ext>
          <Ext href={L.temes}>{t('Tràmits per temes')}</Ext>
          <Ext href={L.bulky}>{t('Recollida de mobles i estris vells')}</Ext>
          <Ext href={L.oacInfo}>{t("Oficines d'Atenció Ciutadana")}</Ext>
          <Ext href={L.seu}>{t('Seu electrònica (tots els tràmits)')}</Ext>
        </div>
        <p className="mt-3 text-body-sm text-on-surface-variant">
          {t("No tenim confirmada l'adreça ni l'horari de l'oficina del districte: la cita prèvia t'indica on i quan.")}
        </p>
      </section>

      <a href="tel:010" className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-secondary px-4 font-label-lg text-label-lg text-on-secondary">
        <Icon name="call" /> {t("Truca al 010")}
      </a>
    </div>
  )
}
