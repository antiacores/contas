import { normalizeText } from '../../lib/text'

export interface SubscriptionService {
  name: string
  domain: string // para pedir su logo a logo.dev
}

// Servicios comunes: se sugieren al escribir y su logo siempre es el correcto. Los
// demás se buscan por nombre (ver `serviceLogo`), así que aquí solo hace falta agregar
// uno si conviene sugerirlo o si por nombre sale el logo de otra empresa.
export const SUBSCRIPTION_SERVICES: SubscriptionService[] = [
  { name: 'Netflix', domain: 'netflix.com' },
  { name: 'Spotify', domain: 'spotify.com' },
  { name: 'Disney+', domain: 'disneyplus.com' },
  { name: 'HBO Max', domain: 'max.com' },
  { name: 'Amazon Prime', domain: 'amazon.com' },
  { name: 'Amazon Prime Video', domain: 'primevideo.com' },
  { name: 'Apple TV+', domain: 'tv.apple.com' },
  { name: 'Apple Music', domain: 'music.apple.com' },
  { name: 'iCloud', domain: 'icloud.com' },
  { name: 'YouTube Premium', domain: 'youtube.com' },
  { name: 'Paramount+', domain: 'paramountplus.com' },
  { name: 'Crunchyroll', domain: 'crunchyroll.com' },
  { name: 'ViX', domain: 'vix.com' },
  { name: 'MUBI', domain: 'mubi.com' },
  { name: 'Audible', domain: 'audible.com' },
  { name: 'Google One', domain: 'one.google.com' },
  { name: 'Microsoft 365', domain: 'microsoft.com' },
  { name: 'Dropbox', domain: 'dropbox.com' },
  { name: 'Notion', domain: 'notion.so' },
  { name: 'Canva', domain: 'canva.com' },
  { name: 'Adobe Creative Cloud', domain: 'adobe.com' },
  { name: 'ChatGPT', domain: 'chatgpt.com' },
  { name: 'Claude', domain: 'claude.ai' },
  { name: 'Duolingo', domain: 'duolingo.com' },
  { name: 'PlayStation Plus', domain: 'playstation.com' },
  { name: 'Xbox Game Pass', domain: 'xbox.com' },
  { name: 'Nintendo Switch Online', domain: 'nintendo.com' },
  { name: 'Fitpass', domain: 'fitpass.com' },
  { name: 'TotalPass', domain: 'totalpass.com' },
  { name: 'Wellhub', domain: 'wellhub.com' },
  { name: 'Anytime Fitness', domain: 'anytimefitness.com' },
  { name: 'Smart Fit', domain: 'smartfit.com.mx' },
  { name: 'Sports World', domain: 'sportsworld.com.mx' },
  { name: 'Uber One', domain: 'uber.com' },
  { name: 'Rappi Pro', domain: 'rappi.com' },
  { name: 'Mercado Libre', domain: 'mercadolibre.com.mx' },
  { name: 'Mercado Pago', domain: 'mercadopago.com.mx' },
  { name: 'Cinépolis Klic', domain: 'cinepolis.com' },
  { name: 'Kindle Unlimited', domain: 'amazon.com' },
  { name: 'Telcel', domain: 'telcel.com' },
  { name: 'Telmex', domain: 'telmex.com' },
  { name: 'Totalplay', domain: 'totalplay.com.mx' },
  { name: 'izzi', domain: 'izzi.mx' },
  { name: 'Megacable', domain: 'megacable.com.mx' },
  { name: 'AT&T', domain: 'att.com' },
  { name: 'Dish', domain: 'dish.com.mx' },
  { name: 'CFE', domain: 'cfe.mx' },
  { name: 'GNP', domain: 'gnp.com.mx' },
]

// Pagos que no son de una marca. Buscarlos traería el logo de una empresa que por
// casualidad se llama igual.
const GENERIC_WORDS = new Set(
  (
    'a al con de del el en la las los mi para por y ' +
    'agua auto carro casa celular clase clases club coche colegiatura curso departamento depa doctor escuela ' +
    'estacionamiento gas gimnasio gym hipoteca ingles internet limpieza luz mantenimiento mensualidad pago ' +
    'pension prestamo psicologa psicologo renta seguro suscripcion telefono terapia yoga'
  ).split(' '),
)

const key = (text: string) =>
  normalizeText(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

// Encuentra "netflix", "Disney Plus" y "Spotify Familiar". Si varios coinciden, gana el
// nombre más largo: "Amazon Prime Video" no es "Amazon Prime".
function findService(name: string): SubscriptionService | undefined {
  const written = `${key(name)} `
  return SUBSCRIPTION_SERVICES.filter((service) => written.startsWith(`${key(service.name)} `)).sort(
    (a, b) => b.name.length - a.name.length,
  )[0]
}

// Dirección del logo dentro de logo.dev: por dominio si el servicio es conocido y, si
// no, por el nombre escrito. `null` cuando no hay una marca que buscar.
export function serviceLogo(name: string): string | null {
  const known = findService(name)
  if (known) return known.domain
  const words = key(name).split(' ')
  if (key(name).length < 2 || words.every((word) => GENERIC_WORDS.has(word))) return null
  return `name/${encodeURIComponent(name.trim())}`
}
