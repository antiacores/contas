import { useRef } from 'react'
import { useToast } from '../../components/ui/toast'
import type { ColorChoice } from '../../lib/colors/palette'
import { finishChoosing, previewColors, syncColors, useColors } from '../../lib/colors/store'
import { errorMessage } from '../../lib/errors'
import { colorsFrom, colorsToSettings } from '../../lib/settings/colors'
import { useSettings } from '../../lib/settings/useSettings'

const SAVE_DELAY_MS = 500

let lastSave: Promise<void> = Promise.resolve()

export function useColorChoice() {
  const colors = useColors()
  const { settings, updateSettings } = useSettings()
  const showToast = useToast()
  const latest = useRef(0)

  async function save(next: ColorChoice | null, change: number) {
    if (change !== latest.current) return // ya eligió otro
    try {
      await updateSettings(colorsToSettings(next))
      if (change === latest.current) finishChoosing()
    } catch (err) {
      if (change !== latest.current) return
      finishChoosing()
      syncColors(colorsFrom(settings))
      showToast(errorMessage(err, 'No se pudieron guardar los colores'))
    }
  }

  // El color se ve al instante. Se guarda uno a la vez, para que gane el último elegido.
  function choose(next: ColorChoice | null, delay = 0) {
    previewColors(next)
    const change = ++latest.current
    const enqueue = () => {
      lastSave = lastSave.then(() => save(next, change))
    }
    if (delay) setTimeout(enqueue, delay)
    else enqueue()
  }

  // El selector del teléfono avisa decenas de veces mientras se arrastra el dedo: se
  // guarda hasta que se detiene.
  const chooseWhileDragging = (next: ColorChoice) => choose(next, SAVE_DELAY_MS)

  return { colors, choose, chooseWhileDragging }
}
