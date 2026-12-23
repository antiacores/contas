// Se descarga hasta que alguien elige un PDF: pesa más que el resto de la app.
// Es la versión "legacy" para que también funcione en iPhones sin actualizar.
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { extractLines } from './pdfLines'
import type { Line } from './statement'

GlobalWorkerOptions.workerSrc = workerUrl

// El archivo y su contraseña no salen del dispositivo.
export async function readPdf(bytes: ArrayBuffer, password?: string): Promise<Line[]> {
  // Se copia porque pdf.js se queda con los bytes, y con contraseña se leen dos veces.
  const task = getDocument({ data: new Uint8Array(bytes.slice(0)), password })
  try {
    return await extractLines(await task.promise)
  } finally {
    void task.destroy()
  }
}
