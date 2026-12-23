import { useSyncExternalStore } from 'react'

// Preferencia de tema de este dispositivo. index.html aplica el tema guardado
// antes de pintar la página, para que no haya un destello claro al abrir.
export type ThemePreference = 'claro' | 'oscuro' | 'sistema'

export const THEME_LABELS: Record<ThemePreference, string> = {
  claro: 'Claro',
  oscuro: 'Oscuro',
  sistema: 'Automático',
}

const STORAGE_KEY = 'contas:theme'
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function getPreference(): ThemePreference {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'oscuro' || saved === 'sistema' ? saved : 'claro'
}

function isDark(): boolean {
  const preference = getPreference()
  return preference === 'oscuro' || (preference === 'sistema' && systemDark.matches)
}

// La barra del navegador lleva el color del fondo, que cada persona puede cambiar.
export function paintBrowserBar() {
  const canvas = getComputedStyle(document.documentElement).getPropertyValue('--color-canvas')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvas)
}

function applyTheme() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'
  paintBrowserBar()
  listeners.forEach((listener) => listener())
}

systemDark.addEventListener('change', applyTheme)

export function setThemePreference(preference: ThemePreference) {
  localStorage.setItem(STORAGE_KEY, preference)
  applyTheme()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, getPreference)
}

export function useIsDark(): boolean {
  return useSyncExternalStore(subscribe, isDark)
}
