import { useSyncExternalStore } from 'react'
import { paintBrowserBar } from '../theme'
import { paletteCss, type ColorChoice } from './palette'

// Los colores viven en la cuenta (user_settings). Aquí se guarda una copia en el
// dispositivo para que index.html los ponga antes de pintar, sin un destello neutro.
const STORAGE_KEY = 'contas:colors'
const STYLE_ID = 'colores' // el mismo que usa index.html

const listeners = new Set<() => void>()
let current = readSaved()
let choosing = false // hay un cambio que la cuenta todavía no confirma

function readSaved(): ColorChoice | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')?.colors ?? null
  } catch {
    return null
  }
}

function apply(colors: ColorChoice | null) {
  current = colors
  let style = document.getElementById(STYLE_ID)
  if (colors) {
    const css = paletteCss(colors)
    if (!style) {
      style = document.createElement('style')
      style.id = STYLE_ID
      document.head.append(style)
    }
    style.textContent = css
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ colors, css }))
  } else {
    style?.remove()
    localStorage.removeItem(STORAGE_KEY)
  }
  paintBrowserBar()
  listeners.forEach((listener) => listener())
}

// Lo que la persona va eligiendo: se ve al instante, antes de guardarse.
export function previewColors(colors: ColorChoice | null) {
  choosing = true
  apply(colors)
}

export function finishChoosing() {
  choosing = false
}

// Lo que dice la cuenta. No interrumpe a quien está eligiendo.
export function syncColors(colors: ColorChoice | null) {
  if (!choosing && JSON.stringify(colors) !== JSON.stringify(current)) apply(colors)
}

// Al cerrar sesión: la siguiente persona empieza con los neutros.
export function clearColors() {
  choosing = false
  if (current) apply(null)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useColors(): ColorChoice | null {
  return useSyncExternalStore(subscribe, () => current)
}
