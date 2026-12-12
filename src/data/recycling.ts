import { getLang } from '../lib/i18n'

/**
 * Dades de reciclatge de Barcelona. Font: Ajuntament de Barcelona (Neteja i residus; Xarxa de Punts Verds;
 * Recollida de mobles i trastos), consultades el desembre de 2026. Només hi ha el que diuen aquestes pàgines:
 * si un residu no hi és, l'app remet al cercador oficial en comptes de suposar-ho.
 */
export type BinId = 'yellow' | 'blue' | 'green' | 'brown' | 'grey' | 'point' | 'bulky'
type L3 = { ca: string; es: string; en: string }
export const pick = (x: L3) => x[getLang()] ?? x.ca

export const OFFICIAL = {
  search: 'https://ajuntament.barcelona.cat/cercador-de-residus/',
  bins: 'https://ajuntament.barcelona.cat/neteja-i-residus/ca/recollida-domestica',
  points: 'https://ajuntament.barcelona.cat/neteja-i-residus/ca/recollida-domestica/xarxa-de-punts-verds',
  bulky: 'https://ajuntament.barcelona.cat/neteja-i-residus/en/household-waste-collection/other-types-waste-collection-system/old-furniture-and-junk-collection',
  bulkyPaid: 'https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/tramit/19980000438',
}

export interface Bin {
  id: BinId
  name: L3
  icon: string
  /** Classes de color (fons + text amb contrast suficient) */
  cls: string
  yes: L3
  no?: L3
}

export const BINS: Bin[] = [
  {
    id: 'yellow', icon: 'package_2', cls: 'bg-yellow-400 text-black',
    name: { ca: 'Envasos (groc)', es: 'Envases (amarillo)', en: 'Packaging (yellow)' },
    yes: {
      ca: "Envasos de plàstic, llaunes de begudes i conserves, brics, tapes i taps metàl·lics, paper d'alumini, film transparent i safates de porexpan.",
      es: 'Envases de plástico, latas de bebidas y conservas, briks, tapas y tapones metálicos, papel de aluminio, film transparente y bandejas de poliespán.',
      en: 'Plastic packaging, drink and food cans, cartons, metal caps and lids, aluminium foil, clear film and polystyrene trays.',
    },
    no: {
      ca: 'Joguets, mànegues de jardí, canonades, cintes de vídeo i CD, i envasos de productes perillosos com dissolvents o pintura.',
      es: 'Juguetes, mangueras de jardín, tuberías, cintas de vídeo y CD, y envases de productos peligrosos como disolventes o pintura.',
      en: 'Toys, garden hoses, pipes, video tapes and CDs, and containers of hazardous products such as solvents or paint.',
    },
  },
  {
    id: 'blue', icon: 'newspaper', cls: 'bg-blue-700 text-white',
    name: { ca: 'Paper i cartró (blau)', es: 'Papel y cartón (azul)', en: 'Paper and cardboard (blue)' },
    yes: {
      ca: 'Caixes i envasos de cartró, diaris, revistes, llibretes sense espiral metàl·lica, sobres, bosses de paper, fulls solts i paper d’embolicar.',
      es: 'Cajas y envases de cartón, periódicos, revistas, libretas sin espiral metálica, sobres, bolsas de papel, hojas sueltas y papel de regalo.',
      en: 'Cardboard boxes and packaging, newspapers, magazines, notebooks without metal spirals, envelopes, paper bags, loose sheets and wrapping paper.',
    },
    no: {
      ca: "Paper brut, com el paper de cuina amb oli (va al marró). Els brics i el paper d'alumini van al groc.",
      es: 'Papel sucio, como el papel de cocina con aceite (va al marrón). Los briks y el papel de aluminio van al amarillo.',
      en: 'Dirty paper, such as oil-stained kitchen paper (goes in brown). Cartons and aluminium foil go in yellow.',
    },
  },
  {
    id: 'green', icon: 'wine_bar', cls: 'bg-green-700 text-white',
    name: { ca: 'Vidre (verd)', es: 'Vidrio (verde)', en: 'Glass (green)' },
    yes: {
      ca: 'Ampolles i pots de vidre, sense taps ni tapes.',
      es: 'Botellas y tarros de vidrio, sin tapones ni tapas.',
      en: 'Glass bottles and jars, without caps or lids.',
    },
    no: {
      ca: 'Gots trencats, vidre pla, miralls, ceràmica, plats, bombetes i fluorescents.',
      es: 'Vasos rotos, vidrio plano, espejos, cerámica, platos, bombillas y fluorescentes.',
      en: 'Broken drinking glasses, flat glass, mirrors, ceramics, plates, light bulbs and fluorescent tubes.',
    },
  },
  {
    id: 'brown', icon: 'compost', cls: 'bg-[#6b4226] text-white',
    name: { ca: 'Orgànica (marró)', es: 'Orgánica (marrón)', en: 'Organic (brown)' },
    yes: {
      ca: 'Restes de carn, peix, pa, fruita, verdura i marisc, closques d’ou i de fruits secs, taps de suro, bosses de te i infusions, marro de cafè, paper de cuina i mocadors bruts d’oli, i restes de jardineria.',
      es: 'Restos de carne, pescado, pan, fruta, verdura y marisco, cáscaras de huevo y de frutos secos, tapones de corcho, bolsitas de té e infusiones, posos de café, papel de cocina y pañuelos con aceite, y restos de jardinería.',
      en: 'Meat, fish, bread, fruit, vegetable and shellfish scraps, egg and nut shells, cork stoppers, tea and infusion bags, coffee grounds, oil-stained kitchen paper and tissues, and garden waste.',
    },
    no: {
      ca: "Restes d'escombrar, cabells, bolquers i excrements d'animals (van al gris).",
      es: 'Restos de barrer, pelo, pañales y excrementos de animales (van al gris).',
      en: 'Sweepings, hair, nappies and animal faeces (these go in grey).',
    },
  },
  {
    id: 'grey', icon: 'delete', cls: 'bg-gray-600 text-white',
    name: { ca: 'Rebuig (gris)', es: 'Resto (gris)', en: 'General waste (grey)' },
    yes: {
      ca: "Burilles, compreses, bolquers, restes d'escombrar, cotó, cabells, bolígrafs i llapis usats, i excrements d'animals. Només el que no es pot recollir de manera selectiva.",
      es: 'Colillas, compresas, pañales, restos de barrer, algodón, pelo, bolígrafos y lápices usados, y excrementos de animales. Solo lo que no se puede recoger de forma selectiva.',
      en: 'Cigarette butts, sanitary pads, nappies, sweepings, cotton, hair, used pens and pencils, and animal faeces. Only what cannot be collected selectively.',
    },
    no: {
      ca: 'Bosses de te i restes de menjar (marró), fusta, CD, envasos amb contingut tòxic o perillós i roba (Punt Verd).',
      es: 'Bolsitas de té y restos de comida (marrón), madera, CD, envases con contenido tóxico o peligroso y ropa (Punto Verde).',
      en: 'Tea bags and food scraps (brown), wood, CDs, packaging with toxic or hazardous contents and clothing (Green Point).',
    },
  },
  {
    id: 'point', icon: 'location_on', cls: 'bg-teal-700 text-white',
    name: { ca: 'Punt Verd', es: 'Punto Verde', en: 'Green Point' },
    yes: {
      ca: 'Roba i calçat, aparells elèctrics i electrònics, piles, oli de cuina i de motor, pintures i vernissos, bombetes i fluorescents, cartutxos de tinta, cables, aerosols, càpsules de cafè, fusta i CD, entre altres.',
      es: 'Ropa y calzado, aparatos eléctricos y electrónicos, pilas, aceite de cocina y de motor, pinturas y barnices, bombillas y fluorescentes, cartuchos de tinta, cables, aerosoles, cápsulas de café, madera y CD, entre otros.',
      en: 'Clothing and footwear, electrical and electronic devices, batteries, cooking and motor oil, paints and varnishes, bulbs and fluorescent tubes, ink cartridges, cables, aerosols, coffee capsules, wood and CDs, among others.',
    },
    no: {
      ca: 'Residus industrials especials, tòxics o perillosos, residus sanitaris i matèria orgànica.',
      es: 'Residuos industriales especiales, tóxicos o peligrosos, residuos sanitarios y materia orgánica.',
      en: 'Special industrial, toxic or hazardous waste, sanitary waste and organic waste.',
    },
  },
  {
    id: 'bulky', icon: 'chair', cls: 'bg-indigo-700 text-white',
    name: { ca: 'Mobles i trastos', es: 'Muebles y trastos', en: 'Furniture and junk' },
    yes: {
      ca: 'Sofàs, portes, mobles, cadires, caixes i llistons de fusta, persianes trencades i joguets grans: servei gratuït de recollida.',
      es: 'Sofás, puertas, muebles, sillas, cajas y listones de madera, persianas rotas y juguetes grandes: servicio gratuito de recogida.',
      en: 'Sofas, doors, furniture, chairs, wooden boxes and slats, broken blinds and large toys: free collection service.',
    },
    no: {
      ca: 'Runa, inodors i similars si has fet obres, i neveres, congeladors o aires condicionats amb CFC (aquests van al Punt Verd).',
      es: 'Escombros, inodoros y similares si has hecho obras, y neveras, congeladores o aires acondicionados con CFC (estos van al Punto Verde).',
      en: 'Rubble, toilets and similar if you have had works done, and fridges, freezers or air conditioners with CFCs (these go to a Green Point).',
    },
  },
]

export interface Item { name: L3; bin: BinId; note?: L3; keys?: string }
const i = (ca: string, es: string, en: string, bin: BinId, keys = '', note?: L3): Item => ({ name: { ca, es, en }, bin, keys, note })
const zone: L3 = { ca: 'Només als Punts Verds de Zona (no als de barri ni als mòbils).', es: 'Solo en los Puntos Verdes de Zona (no en los de barrio ni en los móviles).', en: 'Only at Zone Green Points (not neighbourhood or mobile ones).' }

export const ITEMS: Item[] = [
  // Envasos
  i('Ampolla de plàstic', 'Botella de plástico', 'Plastic bottle', 'yellow', 'ampolla botella aigua water'),
  i('Llauna de beguda o conserva', 'Lata de bebida o conserva', 'Drink or food can', 'yellow', 'llauna lata cola'),
  i('Brics de llet o suc', 'Brik de leche o zumo', 'Milk or juice carton', 'yellow', 'brik bric carton'),
  i('Tap o tapa metàl·lica', 'Tapón o tapa metálica', 'Metal cap or lid', 'yellow', 'tap tapa tapon lid'),
  i("Paper d'alumini", 'Papel de aluminio', 'Aluminium foil', 'yellow', 'alumini aluminio albal foil'),
  i('Film transparent', 'Film transparente', 'Clear film', 'yellow', 'film plastic cling'),
  i('Safata de porexpan', 'Bandeja de poliespán', 'Polystyrene tray', 'yellow', 'porexpan poliespan corcho blanco styrofoam'),
  i('Bossa de plàstic', 'Bolsa de plástico', 'Plastic bag', 'yellow', 'bossa bolsa plastic'),
  // Paper
  i('Caixa de cartró', 'Caja de cartón', 'Cardboard box', 'blue', 'carton caixa caja'),
  i('Diari o revista', 'Periódico o revista', 'Newspaper or magazine', 'blue', 'diari periodico revista paper'),
  i('Llibreta sense espiral metàl·lica', 'Libreta sin espiral metálica', 'Notebook without metal spiral', 'blue', 'llibreta libreta cuaderno'),
  i('Sobre', 'Sobre', 'Envelope', 'blue', 'carta sobre envelope'),
  i('Bossa de paper', 'Bolsa de papel', 'Paper bag', 'blue', 'bossa bolsa paper'),
  i('Full de paper', 'Hoja de papel', 'Sheet of paper', 'blue', 'full hoja paper folio'),
  i("Paper d'embolicar", 'Papel de regalo', 'Wrapping paper', 'blue', 'embolicar regalo regal'),
  // Vidre
  i('Ampolla de vidre', 'Botella de vidrio', 'Glass bottle', 'green', 'ampolla botella vidre vidrio glass vi vino', { ca: 'Sense tap ni tapa.', es: 'Sin tapón ni tapa.', en: 'Without cap or lid.' }),
  i('Pot de vidre', 'Tarro de vidrio', 'Glass jar', 'green', 'pot tarro vidre vidrio conserva', { ca: 'Sense tap ni tapa.', es: 'Sin tapón ni tapa.', en: 'Without cap or lid.' }),
  // Orgànica
  i('Restes de carn', 'Restos de carne', 'Meat scraps', 'brown', 'carn carne os hueso'),
  i('Peix i marisc', 'Pescado y marisco', 'Fish and shellfish', 'brown', 'peix pescado marisc marisco gamba'),
  i('Pa', 'Pan', 'Bread', 'brown', 'pa pan'),
  i('Fruita i verdura', 'Fruta y verdura', 'Fruit and vegetables', 'brown', 'fruita fruta verdura pela mandarina taronja'),
  i("Closca d'ou o de fruits secs", 'Cáscara de huevo o de frutos secos', 'Egg or nut shell', 'brown', 'ou huevo closca cascara fruits secs nueces'),
  i('Tap de suro', 'Tapón de corcho', 'Cork stopper', 'brown', 'suro corcho tap tapon'),
  i('Bossa de te o infusió', 'Bolsita de té o infusión', 'Tea or infusion bag', 'brown', 'te infusio infusion bossa bolsita'),
  i('Marro de cafè', 'Posos de café', 'Coffee grounds', 'brown', 'cafe marro posos'),
  i('Paper de cuina brut', 'Papel de cocina sucio', 'Dirty kitchen paper', 'brown', 'paper cuina cocina tovallola servilleta mocador pañuelo oli aceite', { ca: "Si està brut d'oli o de menjar.", es: 'Si está sucio de aceite o comida.', en: 'If stained with oil or food.' }),
  i('Restes de jardineria', 'Restos de jardinería', 'Garden waste', 'brown', 'jardi jardin poda fulles hojas gespa'),
  // Rebuig
  i('Burilla', 'Colilla', 'Cigarette butt', 'grey', 'burilla colilla cigarret tabac'),
  i('Compresa', 'Compresa', 'Sanitary pad', 'grey', 'compresa tampo higiene'),
  i('Bolquer', 'Pañal', 'Nappy', 'grey', 'bolquer panal diaper'),
  i("Restes d'escombrar", 'Restos de barrer', 'Sweepings', 'grey', 'escombrar barrer pols polvo escombraries'),
  i('Cotó', 'Algodón', 'Cotton', 'grey', 'coto algodon bastonet'),
  i('Cabells', 'Pelo', 'Hair', 'grey', 'cabell pelo hair'),
  i('Bolígraf o llapis usat', 'Bolígrafo o lápiz usado', 'Used pen or pencil', 'grey', 'boligraf boli llapis lapiz pen'),
  i("Excrements d'animals", 'Excrementos de animales', 'Animal faeces', 'grey', 'caca excrement gos perro mascota cat'),
  // Punt Verd
  i('Roba', 'Ropa', 'Clothing', 'point', 'roba ropa samarreta pantalo vestit textil'),
  i('Calçat', 'Calzado', 'Footwear', 'point', 'calcat calzado sabata zapato'),
  i('Fusta', 'Madera', 'Wood', 'point', 'fusta madera'),
  i('CD i DVD', 'CD y DVD', 'CDs and DVDs', 'point', 'cd dvd disc'),
  i('Piles', 'Pilas', 'Batteries', 'point', 'pila piles pilas bateria'),
  i('Oli de cuina usat', 'Aceite de cocina usado', 'Used cooking oil', 'point', 'oli aceite cuina cocina fregir'),
  i('Oli de motor', 'Aceite de motor', 'Motor oil', 'point', 'oli aceite motor cotxe'),
  i('Pintura i vernís', 'Pintura y barniz', 'Paint and varnish', 'point', 'pintura vernis barniz'),
  i('Bombeta o fluorescent', 'Bombilla o fluorescente', 'Light bulb or fluorescent tube', 'point', 'bombeta bombilla llum fluorescent tub led'),
  i('Cartutx de tinta o tòner', 'Cartucho de tinta o tóner', 'Ink or toner cartridge', 'point', 'cartutx cartucho tinta toner impressora'),
  i('Aparell elèctric o electrònic', 'Aparato eléctrico o electrónico', 'Electrical or electronic device', 'point', 'aparell aparato electric electronic mobil movil telefon ordinador tele cargador'),
  i('Cables elèctrics', 'Cables eléctricos', 'Electric cables', 'point', 'cable carregador'),
  i('Pneumàtic petit', 'Neumático pequeño', 'Small tyre', 'point', 'pneumatic neumatico roda rueda'),
  i('Aerosol', 'Aerosol', 'Aerosol', 'point', 'aerosol esprai spray'),
  i('Bateria de cotxe', 'Batería de coche', 'Car battery', 'point', 'bateria cotxe coche'),
  i('Cosmètics', 'Cosméticos', 'Cosmetics', 'point', 'cosmetic maquillatge perfum colonia'),
  i('Radiografies', 'Radiografías', 'X-rays', 'point', 'radiografia'),
  i('Càpsules de cafè', 'Cápsulas de café', 'Coffee capsules', 'point', 'capsula capsules cafe nespresso'),
  i('Envàs amb producte tòxic o perillós', 'Envase con producto tóxico o peligroso', 'Container with toxic or hazardous product', 'point', 'dissolvent disolvente toxic peligroso lleixiu lejia'),
  i('Piles de liti', 'Pilas de litio', 'Lithium batteries', 'point', 'liti litio bateria patinet', zone),
  i('Vidre pla', 'Vidrio plano', 'Flat glass', 'point', 'vidre pla vidrio finestra ventana mirall espejo', zone),
  i('Electrodomèstic gran', 'Electrodoméstico grande', 'Large appliance', 'point', 'electrodomestic nevera congelador rentadora lavadora forn', {
    ca: 'Neveres, congeladors i aires amb CFC: Punt Verd de Zona.', es: 'Neveras, congeladores y aires con CFC: Punto Verde de Zona.', en: 'Fridges, freezers and air conditioners with CFCs: Zone Green Point.',
  }),
  i('Runa', 'Escombros', 'Rubble', 'point', 'runa escombros obra', zone),
  i('Restes de poda', 'Restos de poda', 'Pruning waste', 'point', 'poda arbre branques ramas', zone),
  // Mobles
  i('Sofà', 'Sofá', 'Sofa', 'bulky', 'sofa'),
  i('Moble', 'Mueble', 'Furniture', 'bulky', 'moble mueble armari armario taula mesa llit cama prestatge'),
  i('Porta', 'Puerta', 'Door', 'bulky', 'porta puerta'),
  i('Cadira', 'Silla', 'Chair', 'bulky', 'cadira silla'),
  i('Caixes i llistons de fusta', 'Cajas y listones de madera', 'Wooden boxes and slats', 'bulky', 'caixa caja llisto fusta madera palet'),
  i('Persiana trencada', 'Persiana rota', 'Broken blind', 'bulky', 'persiana'),
  i('Joguet gran', 'Juguete grande', 'Large toy', 'bulky', 'joguet juguete'),
]
