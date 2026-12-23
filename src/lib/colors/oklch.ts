// Cuentas de color. OKLCH describe un color por su luz (0 a 1), su intensidad y su tono.
// A diferencia de HSL, dos colores con la misma luz se ven igual de claros, así que se
// puede aclarar u oscurecer sin que cambie el tono.
export interface Oklch {
  light: number
  chroma: number
  hue: number // radianes
}

type Rgb = [number, number, number] // luz lineal, 0 a 1

const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const toGamma = (value: number) => (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)

const channels = (hex: string) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255) as Rgb

const toHex = (values: number[]) =>
  `#${values
    .map((value) =>
      Math.round(Math.min(Math.max(value, 0), 1) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`

export function fromHex(hex: string): Oklch {
  const [r, g, b] = channels(hex).map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return {
    light: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    chroma: Math.hypot(a, bb),
    hue: Math.atan2(bb, a),
  }
}

function toRgb({ light, chroma, hue }: Oklch): Rgb {
  const a = chroma * Math.cos(hue)
  const b = chroma * Math.sin(hue)
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

// Si la pantalla no puede mostrar un color tan intenso, le baja intensidad, no el tono.
export function hexOf(color: Oklch): string {
  let { chroma } = color
  let rgb = toRgb(color)
  while (chroma > 0 && rgb.some((value) => value < -0.001 || value > 1.001)) {
    chroma = Math.max(chroma - 0.004, 0)
    rgb = toRgb({ ...color, chroma })
  }
  return toHex(rgb.map((value) => toGamma(Math.max(value, 0))))
}

// Igual que color-mix(in srgb, …) de CSS. `amount` es cuánto queda del primero.
export function mix(first: string, second: string, amount: number): string {
  const other = channels(second)
  return toHex(channels(first).map((value, index) => value * amount + other[index] * (1 - amount)))
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// Contraste según WCAG, de 1 (iguales) a 21 (negro sobre blanco). 4.5 es lo mínimo para leer bien.
export function contrast(first: string, second: string): number {
  const [darker, lighter] = [luminance(first), luminance(second)].sort((a, b) => a - b)
  return (lighter + 0.05) / (darker + 0.05)
}
