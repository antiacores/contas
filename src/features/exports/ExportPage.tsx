import { useState } from 'react'
import { ChevronRight, Download, FileChartColumn, FileSpreadsheet, FileText, Upload } from 'lucide-react'
import { Segmented } from '../../components/ui/fields'
import { ListCard, Page, RowButton, RowLink, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { formatLongDate, today } from '../../lib/dates'
import { saveFile } from '../../lib/saveFile'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { PeriodSelector } from '../budgets/components/PeriodSelector'
import { formatPeriod, getPeriodRange } from '../budgets/dateRange'
import { currentPeriod, type BudgetPeriod } from '../budgets/types'
import { cashFlow } from '../movements/amounts'
import { useMovements } from '../movements/useMovements'
import { expensesByCategory } from '../statistics/breakdown'
import { buildExportRows } from './rows'

type Range = 'periodo' | 'todo'
type Format = 'pdf' | 'xlsx' | 'csv'

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: 'periodo', label: 'Un periodo' },
  { value: 'todo', label: 'Todo' },
]

const FORMATS = [
  { id: 'pdf', title: 'PDF', subtitle: 'Resumen para leer o imprimir', icon: FileChartColumn },
  { id: 'xlsx', title: 'Excel', subtitle: 'Para hacer tus propias cuentas', icon: FileSpreadsheet },
  { id: 'csv', title: 'CSV', subtitle: 'Para respaldar o llevar a otra app', icon: FileText },
] as const

export function ExportPage() {
  const { settings } = useSettings()
  const showToast = useToast()
  const [range, setRange] = useState<Range>('periodo')
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod)
  const [busy, setBusy] = useState<Format | null>(null)

  const { start, end } = getPeriodRange(period)
  const { movements, loading, refreshing, error } = useMovements(
    range === 'todo' ? {} : { dateFrom: start, dateTo: end },
  )
  const rates = useCurrencyRates(
    movements.map((movement) => movement.account_currency ?? settings.currency),
    settings.currency,
  )
  const periodName = range === 'todo' ? 'Todo el historial' : formatPeriod(period)
  // Al cambiar de periodo se siguen viendo los datos anteriores un instante:
  // exportar en ese momento daría el archivo equivocado.
  const preparing = refreshing || rates.loading

  async function createFile(format: Format): Promise<Blob> {
    const rows = buildExportRows(movements, settings.currency)
    // Cada formato se descarga hasta que se usa: el de PDF pesa más que toda la pantalla.
    if (format === 'csv') return (await import('./csv')).createCsv(rows)
    if (format === 'xlsx') return (await import('./excel')).createExcel(rows)
    return (await import('./pdf')).createPdf({
      period: periodName,
      createdOn: formatLongDate(today()),
      currency: settings.currency,
      flow: cashFlow(movements, rates.convert),
      categories: expensesByCategory(movements, rates.convert),
      rows,
      missingRates: rates.missing,
    })
  }

  async function handleExport(format: Format) {
    if (busy || preparing) return
    setBusy(format)
    try {
      const name = `Contas - ${periodName}.${format}`
      if (await saveFile(await createFile(format), name)) showToast('Archivo listo')
    } catch {
      showToast('No se pudo crear el archivo. Intenta de nuevo.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Page title="Exportar e importar">
      <Segmented label="Qué exportar" value={range} options={RANGE_OPTIONS} onChange={setRange} />
      {range === 'periodo' && <PeriodSelector period={period} onChange={setPeriod} />}

      {loading && <ListSkeleton rows={3} />}
      {error && <ErrorNote message={error} />}
      {!loading && !error && movements.length === 0 && (
        <EmptyState icon={Download} message="No hay movimientos para exportar en este periodo." />
      )}

      {movements.length > 0 && (
        <>
          <MissingRatesNote currencies={rates.missing} />
          <div className="flex flex-col gap-2">
            <p role="status" className="px-1 text-sm text-muted">
              {preparing
                ? 'Preparando…'
                : `${movements.length.toLocaleString('es-MX')} ${movements.length === 1 ? 'movimiento' : 'movimientos'}`}
            </p>
            <ListCard>
              {FORMATS.map((format) => (
                <li key={format.id} className={preparing ? 'opacity-50' : undefined}>
                  <RowButton
                    onClick={() => void handleExport(format.id)}
                    leading={
                      <format.icon size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />
                    }
                    title={format.title}
                    subtitle={busy === format.id ? 'Creando archivo…' : format.subtitle}
                    value={<Download size={18} aria-hidden="true" className="text-muted" />}
                  />
                </li>
              ))}
            </ListCard>
          </div>
        </>
      )}

      <Section title="Importar">
        <ListCard>
          <li>
            <RowLink
              to="/importar"
              leading={<Upload size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />}
              title="Tu estado de cuenta"
              subtitle="PDF o CSV de tu banco, o un respaldo de Contas"
              value={<ChevronRight size={18} aria-hidden="true" className="text-muted" />}
            />
          </li>
        </ListCard>
      </Section>
    </Page>
  )
}
