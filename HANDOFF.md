# CarmelAlerta · Traspaso de contexto

Documento para que cualquier persona (o cualquier Claude) pueda continuar el proyecto sin haber visto la conversación original.

## Qué es
App web de participación ciudadana del barrio del Carmel (Barcelona). Los vecinos reportan incidencias urbanas con foto y ubicación, las siguen en un mapa, suman puntos y los canjean por premios de comercios locales. Idioma de la interfaz: catalán.

Idea original (resumen del documento de Víctor):
- Mapa interactivo del Carmel: foto + geolocalización + descripción + categoría, y ver si otros ya lo han reportado.
- Categorías: mobiliario urbano, aceras y desperfectos, limpieza y residuos, alumbrado, barreras arquitectónicas, tráfico, obras y calles cortadas, zonas verdes.
- Verificación: IA + moderador humano (en el MVP solo humano).
- Puntos por reportes válidos y por apoyar, confirmar o verificar resoluciones; sorteos con premios de comercios.
- Estados: pendiente de verificación, verificada, comunicada al Ayuntamiento, en proceso, solucionada. Importante: distinguir "publicada en la app" de "aceptada por el Ayuntamiento".
- Sección de noticias y avisos del barrio, y perfiles con puntos, historial y nivel.

## Estado actual (MVP)
- Diseño: exportado de Stitch ("Carmel Alerta Comunitària"). Tokens en `tailwind.config.js` (terracota `#a73313`, azul cobalto, Plus Jakarta Sans + Inter, Material Symbols).
- Stack: React 18 + Vite + TypeScript + Tailwind 3 + Leaflet (OpenStreetMap) + React Router. Supabase opcional.
- Funciona en móvil y en escritorio (breakpoint `lg`, 1024 px).
- Hecho: mapa con pins y filtros, ficha con seguimiento de estados, "donar suport" (+5 pts), reporte (foto comprimida, GPS, dirección aproximada, categoría, descripción, aviso de duplicados a menos de 60 m), moderación manual (verificar +50, rechazar, marcar falsa −100 y 3 faltas = 30 días suspendido, cambiar estado, publicar avisos), comercio (saldo, niveles, canje con código), noticias (avisos + contadores de impacto), perfil.
- Mejoras frente a "Barcelona a la Butxaca" (rama `millores-vs-butxaca`):
  - **Seguimiento y avisos** (`src/lib/follow.ts`, `/avisos`): campanita en cada incidencia, las propias se siguen solas, bandeja con globo en la cabecera, avisos del sistema si el usuario los permite. Se guarda **en el dispositivo** (localStorage, por usuario) y se detecta comparando estados cada 60 s o al volver a la pestaña; no hay push real ni sincronización entre dispositivos (haría falta backend: tabla de follows + Web Push).
  - **Mapa y búsqueda** (`MapPage`, `IncidentList`): buscador de texto y de calle (Nominatim, acotado al Carmel), filtros por estado, orden (recientes, apoyos, cercanía), vista de lista en móvil, enlaces directos `/?inc=ID` (los usa "Compartir").
  - **Guia del barri** (`/guia`, `src/data/opendata.ts`): últimas noticias, teléfonos útiles (112, 092, 061, 010) y capas de fuentes y refugios climáticos desde Open Data BCN. **El cargador de Open Data no se pudo probar contra la API real** (el entorno de desarrollo no llegaba al host): descubre el recurso por CKAN y detecta columnas por nombre; si falla, la Guia lo dice y ofrece reintentar. Comprobar en producción y, si hace falta, fijar los ids de dataset y recurso.
  - **PWA**: `public/sw.js` (offline, tiles cacheados), manifest con iconos y accesos directos, banner de instalación, última lista de incidencias guardada para verla sin conexión. Sin conexión no se puede reportar.
  - **Idiomas** (CA/ES/EN, `src/lib/i18n.tsx`): el texto fuente es el catalán y `t('...')` lo traduce con los diccionarios `i18n.es.ts` y `i18n.en.ts` (si falta, se ve en catalán). El contenido escrito por moderadores y los comercios del seed no se traducen.
  - **Accesibilidad**: enlace "Salta al contingut", foco visible, título y foco por ruta, `aria-pressed` en filtros, diálogo con rol, alternativa en lista al mapa, `prefers-reduced-motion`. No se ha hecho una auditoría WCAG completa.
- Las incidencias pendientes solo las ven su autor y los moderadores.
- Dos modos de datos (`src/data/api.ts`):
  - **Demo** (sin variables de entorno): todo en `localStorage`, con incidencias de ejemplo. En el perfil hay un interruptor "mode moderador (demo)".
  - **Supabase** (con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`): esquema en `supabase/schema.sql` (tablas, RLS, funciones SQL que calculan los puntos en el servidor, bucket de fotos). **El código de Supabase no se ha probado contra un proyecto real.**

## Despliegue
- GitHub: `victormh768-sketch/Carmel-Alerta` (rama `main`).
- Vercel: proyecto `carmel-alerta`, conectado al repo, producción en `carmel-alerta-gamma.vercel.app`, **con Supabase real** (variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` puestas). Detecta Vite solo; `vercel.json` reescribe a `index.html`.
- Si Vercel pide login al abrir la URL, es la protección por defecto: Settings → Deployment Protection → Vercel Authentication.
- Al mover de cuenta: transferir el repo en GitHub y volver a importarlo en Vercel (vercel.com/new). Hay que copiar las dos variables `VITE_SUPABASE_*` al nuevo proyecto de Vercel.

## Cosas que conviene saber
- Los comercios y premios (`src/data/seed.ts` y `supabase/schema.sql`) son de ejemplo. El sorteo solo está anunciado ("Aviat").
- El diseño de Stitch tenía "98% de confianza de la IA" y noticias inventadas; se sustituyeron por verificación humana y avisos reales. No volver a poner cifras de IA que no existan.
- `vite.preview.config.ts` + `VITE_PREVIEW=1` generan una versión de un solo archivo para previsualizar dentro de Claude (sin mapa base, router en memoria, sin Supabase). No afecta al despliegue normal.
- Los tiles de OpenStreetMap sirven para un MVP. Con tráfico alto hay que pasar a un proveedor de pago.
- El zip original del diseño de Stitch no está en el repo; hay que pedirlo a Víctor si se necesita.

## Pendiente y siguientes pasos
1. Supabase y Vercel ya están conectados. Falta probar el flujo completo con datos reales (alta, denuncia con foto, moderación, apoyo).
2. Conseguir 2 o 3 comercios reales del Carmel y sustituir los premios de ejemplo.
3. Sembrar el mapa con incidencias reales antes de lanzar (un mapa vacío no motiva).
4. Notificaciones push reales y seguimiento sincronizado entre dispositivos (hoy es local, ver arriba).
5. Sorteo real entre vecinos (1 tiquet por cada 100 puntos, ya anunciado).
6. IA de verificación (opcional, después de validar que los vecinos participan).
7. Revisar requisitos legales de sorteos en España y RGPD (fotos y ubicaciones) antes de lanzar.
8. Modelo de negocio: comercios que pagan por visibilidad y premios; plan de replicación a otros barrios.

## Cola sin conexión y resumen semanal
- **Denuncias sin cobertura** (`src/lib/outbox.ts`, `AppContext.submitReport/flushOutbox`): solo con Supabase. Si falla la red al enviar, la denuncia (con foto) se guarda en IndexedDB y se reenvía sola al volver `online`, al abrir la app y cada 60 s. Se ve y se puede descartar en `/avisos`. El `id` lo genera el cliente (también para la ruta de la foto), así que un reintento tras perder la respuesta no duplica (23505 se trata como éxito). Si el error no es de red (cuenta suspendida, etc.) se descarta y se avisa. Limitación: solo funciona con la app abierta; no hay Background Sync del service worker.
- **Resumen semanal** (`src/lib/digest.ts`, `WeeklyDigest`): tarjeta en Notícies y Avisos, calculada en el dispositivo (nuevas verificadas en 7 días, solucionadas por `updated_at`, abiertas, la más apoyada) con botón de compartir. No hay correo ni push semanal: eso necesita backend (Edge Function programada + proveedor de correo).
- `support_incident` no toca `updated_at`, así que "solucionadas esta semana" solo cuenta cambios de estado reales.

## Transparencia y cierre del ciclo
- `/transparencia` (`TransparencyPage`, `src/lib/transparency.ts`): % resueltas, tiempo típico (mediana) hasta comunicar al Ayuntamiento y hasta resolver, las que llevan >30 días, resolución por categoría y las 5 que más esperan. En la ficha de cada incidencia, fecha bajo cada paso y "Solucionada en X días" / "Lleva X días esperando".
- **Requiere migración en Supabase**: `supabase/migrations/20261211_incident_events.sql` (tabla `incident_events` + trigger que registra cada cambio de estado público + relleno inicial con el estado actual). Es solo aditiva; ya está también al final de `schema.sql`. Mientras no se aplique, la app funciona igual y usa `updated_at` como fecha del estado actual (no hay fechas de pasos intermedios).
- Las incidencias anteriores a la migración solo tienen la fecha de su último cambio.
- Pendiente: el moderador marca "comunicada" a mano; no hay integración con el sistema del Ayuntamiento (IRIS / Línia Barcelona).

## Portada (Inici)
- `/` es ahora una portada (`HomePage`): saludo, incidencias abiertas, tiempo y calidad del aire del Carmel (`lib/weather.ts`, Open-Meteo, sin clave, caché 30 min; si falla no se muestra nada), botón grande de reportar, rejilla de accesos (mapa, cerca de mí, guía, avisos con contador, transparencia, noticias, comercio, mis incidencias/entrar, perfil), resumen semanal, últimas noticias y teléfonos de utilidad (112, 092, 061, 080, 010).
- El mapa pasa a `/mapa`. Los enlaces antiguos `/?inc=ID` redirigen a `/mapa?inc=ID`. El mapa acepta `?vista=llista`, `?ordre=prop` y `?filtre=meves`.
- Barra inferior: Inici, Mapa, Reportar, Guia, Notícies (Comerç se llega desde la portada).
- Open-Meteo no se pudo probar desde el sandbox contra el servicio real (se probó con respuestas simuladas). Comprobar en producción que se ven tiempo y aire.
- Revisar los teléfonos antes de promocionar la app.

## Avisos push (Web Push, gratis)
- Cliente: `src/lib/push.ts` (`syncPush`) suscribe el dispositivo tras dar permiso en `/avisos` y lo guarda con `save_push_subscription`; al cerrar sesión se borra (`delete_push_subscription`). `public/sw.js` muestra el aviso (no si la app está visible; misma `tag` que los avisos locales para no duplicar).
- Servidor: migración `supabase/migrations/20261212_push.sql` (tabla `push_subscriptions` sin políticas, funciones, `incident_events.notified_at`, trigger con `pg_net`) y Edge Function `supabase/functions/send-push` (sin verify_jwt; reclama el evento con `notified_at` de forma atómica, así una llamada falsa o repetida no envía nada).
- Destinatarios: autor de la incidencia y quienes la han apoyado (`votes`). Los «seguimientos» manuales siguen siendo solo del dispositivo y no reciben push.
- Claves VAPID: las genera la propia función la primera vez y las guarda en `push_config` (solo accesible con el rol de servicio; migración `20261212_push_config.sql`). El cliente pide la clave pública con un GET a la función. No hay secretos que configurar. Si se borra la fila de `push_config`, se generan claves nuevas y los dispositivos ya suscritos dejan de recibir hasta que se vuelvan a suscribir (reabren la app).
- iPhone: solo con la app instalada en la pantalla de inicio (iOS 16.4+).
- Pendiente de probar con un dispositivo real: el envío final (FCM/APNs) no se puede probar desde el sandbox.

## Què vols reciclar? (`/reciclar`)
- `RecyclePage` + `src/data/recycling.ts`: buscador de ~75 residuos (CA/ES/EN, sin acentos) que dice a qué contenedor va (envases, papel, vidrio, orgánica, resto), Punto Verde o servicio de muebles y trastos; fichas de cada contenedor con «va / no va», recogida gratuita de muebles (calle-día, 20:00–22:00; 010 y 900 226 226) y enlaces oficiales (buscador de residuos, mapa de Puntos Verdes, servicio de pago de volúmenes).
- Solo contiene lo que dicen las páginas oficiales del Ayuntamiento (consultadas en diciembre de 2026). Lo que no está se remite al buscador oficial en vez de suponerlo. Revisar si cambian las normas.
- No incluye direcciones de Puntos Verdes del Carmel (la página oficial no las listaba): pendiente, mejor con datos abiertos o confirmándolo con el Ayuntamiento.
- Enlazado desde la portada (sustituye al atajo de Perfil, que sigue en la cabecera) y desde la Guía.

## Moderadores: publicar directamente
- En «Nova incidència», un moderador ve la casilla «Publica-la directament al mapa» (marcada por defecto): se crea y se verifica al momento (`submitReport(..., { publish: true })`). Sirve para dar de alta incidencias reales desde el móvil. Si falla la verificación, queda pendiente en Moderación.
- Migración `20261212_moderator_self_publish.sql`: `moderate_incident` no da los 50 puntos cuando el autor es el propio moderador (evita acumular premios). Sin aplicarla, la casilla funciona igual pero el moderador sumaría puntos.

## Agenda del barrio (`/agenda`)
- `AgendaPage`, `src/lib/agenda.ts`, `src/lib/useAgenda.ts`. Actividades con título, tipo (fiesta, cultura, deporte, mercado, infantil, comunidad, otros), día y hora (fin opcional), lugar, dirección, descripción y enlace. Lista agrupada por día (Hoy/Mañana), filtros por periodo (todo, hoy, 7 días, fin de semana) y tipo, «Añadir al calendario» (.ics), «Cómo llegar» (OpenStreetMap), compartir. Las pasadas se ocultan. Caché local para verla sin conexión.
- Los moderadores añaden, editan y borran desde la propia página. Tabla `agenda_events` (migración `20261212_agenda.sql`: lectura pública, escritura solo moderadores, con `grant` explícitos). No hay actividades de ejemplo: las carga un moderador.
- La portada muestra «Próximas actividades» y un acceso a la agenda (sustituye al atajo de Notícies, que sigue en la barra inferior).
- Las horas se interpretan en la zona horaria del navegador del moderador (esperable: Madrid).
- Pendiente: el programa de la Festa Major sigue siendo un aviso de texto; se puede pasar a la agenda actividad por actividad.

## Cómo arrancar
    npm install
    npm run dev

## Com arribar i tràmits (`/com-arribar`)
Pàgina estàtica `src/pages/ArrivePage.tsx`: metro L5 (El Carmel), línies d'autobús properes a l'estació (19, 22, 24, 87, 102, 112, 119, 129, 185, H2, V19, V21, V23, V25, segons Transit/TMB), búnquers (info de guies no oficials, sense horaris) i enllaços verificats a tràmits (cita prèvia OAC, volant de padró, mobles vells, seu electrònica). No s'ha confirmat l'adreça/horari de l'OAC del districte; no s'inventa. Els enllaços es poden trencar si l'Ajuntament/TMB els canvia: revisar de tant en tant.

## Informe del barri (`/informe`)
`src/lib/report.ts` + `src/pages/NeighbourhoodReportPage.tsx` (enllaçat des de Transparència). Períodes: aquest mes / mes passat / 90 dies. Mostra incidències noves, resoltes, temps típic, carrers amb més incidències (agrupats pel text de l'adreça abans de la coma, sense número), tipus, i les 5 pendents més antigues de tot el barri. Botó d'imprimir/PDF (`window.print`, la barra de navegació queda tal qual) i copiar resum. Només dades verificades; sense migracions.

## Serveis a prop teu (`/serveis`)
`src/lib/services.ts` + `src/pages/ServicesPage.tsx`. Una sola consulta Overpass (OpenStreetMap, amb mirall de reserva) per al barri + marge; categories: farmàcies, salut, biblioteques, centres cívics, mercats, jocs infantils, Bicing, cinemes, comissaries, benzineres. Es guarda a localStorage 7 dies (`carmel-alerta:services:v1`) i s'usa com a reserva si la xarxa falla. Ordenat per distància a la posició de l'usuari (o al centre del Carmel). «Com s'hi va» obre indicacions d'OpenStreetMap. Probat només amb respostes simulades; no s'ha provat contra Overpass real des del sandbox. Dades col·laboratives: poden estar incompletes (es diu a la pàgina).

## Tres millores (avisos a seguidors, punts de reciclatge, presentació)
- **Avisos push a qui només segueix**: taula `incident_follows` + RPC `sync_follows(uuid[])` (migració `20261213_follows.sql`). El client sincronitza la llista de seguiments (`AppContext`, efecte sobre `followKey`) i la Edge Function `send-push` afegeix els seguidors als destinataris (autor + votants + seguidors). Cal aplicar la migració i **redesplegar `send-push`**. Mode demo: no fa res.
- **Punts de reciclatge**: nova categoria `recycling` a `/serveis` (OSM `amenity=recycling`), enllaçada des de `/reciclar`. La cache de serveis passa a `v2`. No hi ha horari de recollida per adreça: no hi ha dades oficials accessibles; es remet al cercador oficial.
- **Presentació d'entrada** (`Onboarding.tsx`): 4 pantalles a la primera visita a `/`, es pot tornar a veure amb `/?intro=1` (enllaç a la Guia). Es recorda a localStorage `carmel-alerta:onboarded`.

## Serveis: càrrega més robusta
`loadServices(group)`: el grup `core` (tot excepte reciclatge) i el grup `recycling` (molt més gran) es demanen per separat, i aquest últim només en obrir-lo. Prova 3 servidors Overpass en ordre (overpass-api.de, kumi, private.coffee), amb temps màxim de 45 s, i detecta respostes 200 que en realitat són avisos de saturació. Si tot falla, l'error mostra el detall per servidor. Cache `carmel-alerta:services:v3:<grup>`.

## Traducció amb Google
`src/components/TranslateLink.tsx`: enllaç «Tradueix amb Google» que obre translate.google.com amb el text (màx. 1500 caràcters) a l'idioma de l'app. Està a la fitxa d'incidència, als avisos/notícies i a l'agenda. Només s'envia text a Google si la persona fa clic; no hi ha cap clau ni script de Google a la pàgina (el giny de Google Translate trencaria React i el mapa).

## Segona comparació amb Butxaca (desembre 2026)
- **Envia-ho a l'Ajuntament** (`SendToCity.tsx`, a la fitxa d'incidències obertes): text en català per copiar, formulari d'atencioenlinia i 900 226 226. No s'envia res automàticament; el moderador continua marcant «comunicada» a mà.
- **Previsió de 4 dies** en tocar la targeta del temps a Inici (Open-Meteo).
- **Preferits** a `/serveis` (`lib/favorites.ts`, només al dispositiu).

## Millores locals (desembre 2026)
- **Mida del text** (Perfil): 100/115/130 %. La tipografia de Tailwind passa de px a rem perquè escali; `lib/textSize.ts`, aplicada a `main.tsx`.

## Esborrar incidències i referència de l'Ajuntament (desembre 2026)
- **Esborrar**: l'autor només les seves, els moderadors qualsevol (fitxa de la incidència i pàgina de Moderació). Es fa amb la funció `delete_incident` (migració `20261215_delete_incident_and_ref.sql`, ja aplicada a Supabase); retorna la URL de la foto i el client la retira (política nova perquè els moderadors puguin retirar fotos d'altri). Cascada: suports, historial i seguiments.
- **Referència de l'Ajuntament**: els moderadors la posen a Moderació → Seguiment (`set_incident_ref`); es mostra a la fitxa amb enllaç al portal. Columna `incidents.official_ref`.
- Nota: la política de lectura d'`incidents` en producció amaga les «solucionades» (`status <> 'solved'`) i no és al repositori; per això l'esborrat usa una funció i no una política de DELETE.
