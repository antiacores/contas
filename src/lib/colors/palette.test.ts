import { describe, expect, it } from 'vitest'
import { contrast, fromHex, hexOf } from './oklch'
import { buttonShine, NEUTRAL, paletteCss, paletteTokens, PRESETS, presetName, type ColorChoice } from './palette'

// Elecciones difíciles a propósito: extremos, colores muy vivos y letra igual al fondo.
const HARD = ['#000000', '#ffffff', '#808080', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff69b4']
const CHOICES: ColorChoice[] = [
  NEUTRAL,
  ...PRESETS.flatMap((preset) => preset.colors ?? []),
  ...HARD.flatMap((background) =>
    HARD.flatMap((text) => [
      { background, text, accent: text },
      { background, text, accent: background },
    ]),
  ),
]

const BACKGROUNDS = ['canvas', 'surface', 'sunken', 'line'].map((name) => `--color-${name}` as const)
const LETTERS = ['ink', 'soft', 'muted', 'success-ink', 'warning-ink', 'error-ink'].map(
  (name) => `--color-${name}` as const,
)

describe('colores por persona', () => {
  it('convierte de ida y vuelta sin cambiar el color', () => {
    for (const hex of [...HARD, '#2f2b28', '#c2577f']) expect(hexOf(fromHex(hex))).toBe(hex)
  })

  it.each([
    ['claro', false],
    ['oscuro', true],
  ])('en modo %s todo se lee, sin importar lo que se elija', (_mode, dark) => {
    for (const choice of CHOICES) {
      const tokens = paletteTokens(choice, dark)
      for (const letter of LETTERS) {
        for (const background of [...BACKGROUNDS, '--glow-1', '--glow-2', '--glow-3'] as const) {
          const label = `${JSON.stringify(choice)} ${letter} sobre ${background}`
          expect(contrast(tokens[letter], tokens[background]), label).toBeGreaterThanOrEqual(4.5)
        }
      }
      const accent = tokens['--color-accent']
      expect(contrast(accent, tokens['--color-canvas']), JSON.stringify(choice)).toBeGreaterThanOrEqual(2.9)
      for (const fill of [accent, buttonShine(accent)]) {
        expect(contrast(tokens['--color-on-accent'], fill), JSON.stringify(choice)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('el modo oscuro es oscuro y el claro es claro', () => {
    for (const choice of CHOICES) {
      expect(fromHex(paletteTokens(choice, false)['--color-canvas']).light).toBeGreaterThan(0.85)
      expect(fromHex(paletteTokens(choice, true)['--color-canvas']).light).toBeLessThan(0.31)
    }
  })

  it('respeta el fondo elegido cuando ya es claro', () => {
    for (const { colors } of PRESETS) {
      if (colors) expect(paletteTokens(colors, false)['--color-canvas']).toBe(colors.background)
    }
  })

  it('reconoce los colores listos', () => {
    expect(presetName(null)).toBe('Original')
    expect(presetName({ ...PRESETS[1].colors! })).toBe('Rosa')
    expect(presetName({ ...NEUTRAL, accent: '#ff0000' })).toBeUndefined()
  })

  it('la hoja de estilos trae los dos modos', () => {
    expect(paletteCss(NEUTRAL)).toMatch(
      /^:root:root\{--color-canvas:#.*:root:root\[data-theme='dark'\]\{--color-canvas:#/,
    )
  })
})
