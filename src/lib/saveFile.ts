// Entrega un archivo a la persona. En el celular abre el menú de compartir, que
// permite guardarlo o enviarlo: en una app instalada en iPhone, la descarga
// normal abre el archivo sin dejar un camino claro para volver. En computadora
// se descarga.
//
// Devuelve false si la persona cerró el menú sin elegir nada.
export async function saveFile(blob: Blob, name: string): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type })
  const isTouch = window.matchMedia('(pointer: coarse)').matches

  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      // Cualquier otro rechazo (por ejemplo, tardó demasiado): se descarga.
    }
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}
