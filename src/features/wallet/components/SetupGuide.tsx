import type { ReactNode } from 'react'
import { Copy } from 'lucide-react'
import { IconButton } from '../../../components/ui/Button'
import { Card, Section } from '../../../components/ui/layout'
import { useToast } from '../../../components/ui/toast'
import { WALLET_PUBLIC_KEY, WALLET_URL } from '../api/wallet'

// Apple no deja que una app cree la automatización: la persona la arma una vez en
// Atajos. Los nombres "clave", "monto", "comercio" y "tarjeta" son los parámetros de
// register_wallet_payment en la base; si cambian allá, cambian aquí.
export function SetupGuide({ accessKey }: { accessKey: string }) {
  return (
    <Section title="Cómo configurarlo">
      <Card className="p-5">
        <ol className="flex flex-col gap-6">
          <Step number={1} title="Crea la automatización">
            <p>
              En tu iPhone abre <B>Atajos</B> → <B>Automatización</B> → <B>+</B> y elige <B>Wallet</B>. Antes de iOS 26
              se llama <B>Transacción</B>.
            </p>
            <p>
              Marca tus tarjetas, elige <B>Ejecutar inmediatamente</B> y sigue hasta{' '}
              <B>Nueva automatización en blanco</B>.
            </p>
          </Step>

          <Step number={2} title="Dile a dónde mandar el pago">
            <p>
              Agrega la acción <B>Obtener contenido de URL</B> y pega esta dirección:
            </p>
            <CopyValue label="Dirección" value={WALLET_URL} />
            <p>
              Abre las opciones de la acción. En <B>Método</B> elige <B>POST</B>. En <B>Encabezados</B> agrega uno que
              se llame <B>apikey</B>, con este valor:
            </p>
            <CopyValue label="Valor de apikey" value={WALLET_PUBLIC_KEY} />
          </Step>

          <Step number={3} title="Agrega los datos del pago">
            <p>
              En <B>Solicitar cuerpo</B> deja <B>JSON</B> y agrega cuatro campos de texto, escritos así, en minúsculas.
              El primero lleva tu clave:
            </p>
            <CopyValue label="clave" value={accessKey} />
            <p>
              Los otros tres se llenan con la variable <B>Entrada del atajo</B>. Tócala después de ponerla para elegir
              qué dato usar:
            </p>
            <dl className="flex flex-col divide-y divide-line rounded-input bg-sunken px-4">
              <Field name="monto" value="Monto, Importe o Cantidad" />
              <Field name="comercio" value="Comercio" />
              <Field name="tarjeta" value="Tarjeta o pase" />
            </dl>
          </Step>

          <Step number={4} title="Pide que te avise">
            <p>
              Agrega la acción <B>Mostrar notificación</B> con la variable <B>Contenido de URL</B>. Así verás en cada
              pago si se anotó.
            </p>
            <p>Guarda y paga algo. La primera vez que uses cada tarjeta, Contas te preguntará aquí de qué cuenta es.</p>
          </Step>
        </ol>
      </Card>
      <p className="px-1 text-[13px] text-muted">
        La clave es solo tuya y únicamente sirve para anotar gastos: con ella nadie puede ver tu dinero. Si alguien más
        usa Contas, debe entrar con su cuenta y copiar la suya.
      </p>
    </Section>
  )
}

function B({ children }: { children: ReactNode }) {
  return <strong className="font-medium text-ink">{children}</strong>
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[13px] font-semibold text-soft"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 text-[15px] text-soft">
        <h3 className="pt-0.5 font-semibold text-ink">{title}</h3>
        {children}
      </div>
    </li>
  )
}

function Field({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <dt className="font-medium text-ink">{name}</dt>
      <dd className="text-right text-sm text-muted">{value}</dd>
    </div>
  )
}

function CopyValue({ label, value }: { label: string; value: string }) {
  const showToast = useToast()

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value)
      showToast('Copiado')
    } catch {
      showToast('No se pudo copiar. Mantén presionado el texto para copiarlo.')
    }
  }

  return (
    <div className="flex items-center gap-1 rounded-input bg-sunken py-1 pr-1 pl-4">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{label}</p>
        <p className="truncate text-sm text-ink select-all">{value}</p>
      </div>
      <IconButton label={`Copiar ${label}`} onClick={() => void handleCopy()}>
        <Copy size={18} />
      </IconButton>
    </div>
  )
}
