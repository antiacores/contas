import type { ColorChoice } from '../colors/palette'
import type { UserSettings } from './types'

type ColorSettings = Pick<UserSettings, 'background_color' | 'text_color' | 'accent_color'>

export function colorsFrom({ background_color, text_color, accent_color }: ColorSettings): ColorChoice | null {
  if (!background_color || !text_color || !accent_color) return null
  return { background: background_color, text: text_color, accent: accent_color }
}

export function colorsToSettings(colors: ColorChoice | null): ColorSettings {
  return {
    background_color: colors?.background ?? null,
    text_color: colors?.text ?? null,
    accent_color: colors?.accent ?? null,
  }
}
