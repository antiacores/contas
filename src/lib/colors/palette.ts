import { contrast, fromHex, hexOf, mix, type Oklch } from './oklch'

// Lo que elige la persona. Con estos tres tonos se calcula toda la paleta, en claro y en
// oscuro (D-025). `null` significa los neutros de siempre, los de src/styles/index.css.
export interface ColorChoice {
  background: string
  text: string
  accent: string
}

export interface Preset {
  name: string
  colors: ColorChoice | null
}

// Los mismos neutros de index.css: punto de partida para quien empieza a cambiar colores.
export const NEUTRAL: ColorChoice = { background: '#faf8f4', text: '#2f2b28', accent: '#2f2b28' }

export const PRESETS: Preset[] = [
  { name: 'Original', colors: null },
  { name: 'Rosa', colors: { background: '#fdeaf0', text: '#4a2435', accent: '#c2577f' } },
  { name: 'Durazno', colors: { background: '#feebe0', text: '#4b2c20', accent: '#c9683f' } },
  { name: 'Limón', colors: { background: '#fbf5cf', text: '#3d3716', accent: '#8f7a14' } },
  { name: 'Menta', colors: { background: '#e0f5ea', text: '#1d3b30', accent: '#2f8a68' } },
  { name: 'Cielo', colors: { background: '#e3f1fc', text: '#1c3448', accent: '#3a7fb5' } },
  { name: 'Lavanda', colors: { background: '#eeeafc', text: '#312a50', accent: '#7a62c4' } },
  { name: 'Perla', colors: { background: '#f1f3f5', text: '#25292e', accent: '#4a5560' } },
]

const isSame = (a: ColorChoice | null, b: ColorChoice | null) =>
  a === b || (a !== null && b !== null && a.background === b.background && a.text === b.text && a.accent === b.accent)

export function presetName(colors: ColorChoice | null): string | undefined {
  return PRESETS.find((preset) => isSame(preset.colors, colors))?.name
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

// Oscurece (o aclara, en modo oscuro) un color hasta que contraste con todos los fondos.
function readable(color: Oklch, backgrounds: string[], ratio: number, dark: boolean): string {
  const limit = dark ? 1 : 0
  let light = clamp(color.light, 0, 1)
  let hex = hexOf({ ...color, light })
  while (light !== limit && backgrounds.some((background) => contrast(hex, background) < ratio)) {
    light = clamp(light + (dark ? 0.01 : -0.01), 0, 1)
    hex = hexOf({ ...color, light })
  }
  return hex
}

// El botón principal tiene un brillo arriba (glass-dark en index.css), así que su letra
// debe leerse sobre el color y también sobre el color con ese brillo. Es más tenue que el
// de los neutros para no tener que oscurecer tanto el color elegido.
const SHINE = 0.94
export const buttonShine = (accent: string) => mix(accent, '#ffffff', SHINE)

function buttonColors(accent: Oklch, canvas: string, dark: boolean) {
  const letters = [0.985, 0.2].map((light) => hexOf({ light, chroma: 0.012, hue: accent.hue }))
  // En oscuro, un color se aclara a pastel y un gris, casi a blanco, como en los neutros.
  const start = dark ? Math.max(accent.light, accent.chroma < 0.03 ? 0.92 : 0.72) : accent.light
  let fill = readable({ ...accent, light: start }, [canvas], 3, dark)
  let { light } = fromHex(fill)
  for (;;) {
    const letter = letters.find((option) => [fill, buttonShine(fill)].every((color) => contrast(option, color) >= 4.5))
    if (letter) return { fill, letter }
    light += dark ? 0.01 : -0.01
    fill = hexOf({ ...accent, light })
  }
}

// Los estados conservan su tono, porque significan algo; solo se ajustan para leerse.
const STATUS = { success: '#6f8e72', warning: '#c69b5b', error: '#a7645c' }

export type Tokens = Record<`--${string}`, string>

export function paletteTokens(choice: ColorChoice, dark: boolean): Tokens {
  const chosen = fromHex(choice.background)
  const text = fromHex(choice.text)
  // Un fondo del otro modo conserva su tono y toma la luz normal de este.
  const base: Oklch = dark
    ? chosen.light < 0.4
      ? { ...chosen, light: clamp(chosen.light, 0.17, 0.3) }
      : { ...chosen, light: 0.215, chroma: Math.min(chosen.chroma, 0.032) }
    : { ...chosen, light: chosen.light < 0.4 ? 0.94 : clamp(chosen.light, 0.86, 0.98) }
  // Otro tono de la misma familia, un poco más claro o más oscuro que el fondo.
  const shade = (light: number, chroma = 1, turn = 0) =>
    hexOf({ light: base.light + light, chroma: base.chroma * chroma, hue: base.hue + turn })

  const canvas = shade(0)
  const surface = dark ? shade(0.04) : hexOf({ ...base, light: 0.995, chroma: Math.min(base.chroma * 0.2, 0.008) })
  const sunken = shade(dark ? 0.075 : -0.02, 1.1)
  const line = shade(dark ? 0.1 : -0.055, 1.2)
  const glows = [-0.4, 0.4, 0].map((turn) => shade(dark ? 0.09 : -0.055, 1.5, turn))

  const backgrounds = [canvas, surface, sunken, line, ...glows]
  const letters = (light: number, ratio: number) =>
    readable({ ...text, light, chroma: Math.min(text.chroma, dark ? 0.06 : 0.2) }, backgrounds, ratio, dark)
  // La letra secundaria y la discreta parten de la principal, un paso más suaves cada una.
  const ink = letters(dark ? 0.95 : text.light, 8)
  const inkLight = fromHex(ink).light
  const status = (hex: string) => readable(fromHex(hex), backgrounds, 4.5, dark)
  const button = buttonColors(fromHex(choice.accent), canvas, dark)

  return {
    '--color-canvas': canvas,
    '--color-surface': surface,
    '--color-sunken': sunken,
    '--color-line': line,
    '--color-line-strong': shade(dark ? 0.17 : -0.11, 1.4),
    '--color-sand': mix(button.fill, canvas, 0.5),
    '--color-ink': ink,
    '--color-soft': letters(inkLight + (dark ? -0.1 : 0.17), 5.5),
    '--color-muted': letters(inkLight + (dark ? -0.22 : 0.24), 4.6),
    '--color-accent': button.fill,
    '--color-on-accent': button.letter,
    '--accent-shine': `${SHINE * 100}%`,
    '--color-success-ink': status(STATUS.success),
    '--color-warning-ink': status(STATUS.warning),
    '--color-error-ink': status(STATUS.error),
    '--glow-1': glows[0],
    '--glow-2': glows[1],
    '--glow-3': glows[2],
  }
}

const block = (selector: string, tokens: Tokens) =>
  `${selector}{${Object.entries(tokens)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}`

// ":root:root" le gana a index.css sin importar cuál se cargue primero.
export function paletteCss(choice: ColorChoice): string {
  return (
    block(':root:root', paletteTokens(choice, false)) +
    block(":root:root[data-theme='dark']", paletteTokens(choice, true))
  )
}
