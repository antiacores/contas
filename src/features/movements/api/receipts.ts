import { supabase } from '../../../lib/supabase'

const receipts = () => supabase.storage.from('comprobantes')
const LINK_SECONDS = 60 * 60

// Guarda la foto en la carpeta de la persona y devuelve su ruta.
export async function uploadReceipt(userId: string, photo: Blob): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const { error } = await receipts().upload(path, photo, { contentType: 'image/jpeg' })
  if (error) throw error
  return path
}

// Las fotos son privadas: para verlas se pide un enlace que caduca en una hora.
export async function getReceiptUrl(path: string): Promise<string> {
  const { data, error } = await receipts().createSignedUrl(path, LINK_SECONDS)
  if (error) throw error
  return data.signedUrl
}

// Si falla no se avisa: el movimiento ya cambió, y lo único que queda es una foto
// que nadie más puede ver.
export async function removeReceipt(path: string): Promise<void> {
  await receipts()
    .remove([path])
    .catch(() => undefined)
}
