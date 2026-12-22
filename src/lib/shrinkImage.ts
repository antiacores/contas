import { FormError } from './FormError'

const MAX_SIDE = 1600 // suficiente para leer un ticket
const QUALITY = 0.8

// Achica una foto y la convierte a JPEG: de varios megas a unos cientos de KB, y sin
// los datos que guarda la cámara, como el lugar donde se tomó.
export async function shrinkImage(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()

    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white' // JPEG no tiene transparencia: sin esto, saldría negra
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
    if (!blob) throw new Error('canvas vacío')
    return blob
  } catch {
    throw new FormError('No se pudo leer la foto. Prueba con otra.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
