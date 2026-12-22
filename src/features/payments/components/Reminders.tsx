import { useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Segmented } from '../../../components/ui/fields'
import { Card, Section } from '../../../components/ui/layout'
import { useToast } from '../../../components/ui/toast'
import { saveFile } from '../../../lib/saveFile'
import { buildReminders, type ReminderDay } from '../reminders'
import type { ScheduledPayment } from '../schedule'

const OPTIONS: { value: ReminderDay; label: string }[] = [
  { value: '0', label: 'Ese día' },
  { value: '1', label: '1 día antes' },
  { value: '3', label: '3 días antes' },
]

// Los avisos los da el calendario del teléfono: llegan aunque Contas esté cerrada.
export function Reminders({ payments }: { payments: ScheduledPayment[] }) {
  const showToast = useToast()
  const [reminder, setReminder] = useState<ReminderDay>('1')

  async function handleAdd() {
    try {
      const file = new Blob([buildReminders(payments, reminder)], { type: 'text/calendar' })
      if (await saveFile(file, 'Pagos de Contas.ics')) showToast('Recordatorios listos')
    } catch {
      showToast('No se pudieron crear los recordatorios. Intenta de nuevo.')
    }
  }

  return (
    <Section title="Recordatorios">
      <Card className="flex flex-col gap-4 p-5">
        <p className="text-sm text-soft">
          Agrega tus pagos al calendario de tu teléfono y te avisará a las 9 de la mañana.
        </p>
        <Segmented label="Cuándo avisar" value={reminder} options={OPTIONS} onChange={setReminder} />
        <Button onClick={() => void handleAdd()}>
          <CalendarPlus size={18} aria-hidden="true" />
          Agregar a mi calendario
        </Button>
        <p className="text-[13px] text-muted">
          En iPhone, si no aparece Calendario, elige "Guardar en Archivos" y abre el archivo desde ahí. Si después
          cambias un pago, cámbialo también en tu calendario.
        </p>
      </Card>
    </Section>
  )
}
