import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { jsPDF } from 'jspdf'
import { ANA, API_URL, BETO, expect, insert, prepare, signIn, test } from './app.ts'

const pesos = (extra = {}) => insert('accounts', { name: 'Nómina', type: 'nomina', initial_balance: 5000, ...extra })

const save = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click()

async function expectBalance(page: Page, account: string, balance: string) {
  await page.goto('/cuentas')
  await expect(page.getByRole('listitem').filter({ hasText: account })).toContainText(balance)
}

test('sin sesión, la app pide entrar', async ({ page }) => {
  await page.goto('/cuentas')
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})

test('nadie ve las cuentas de otra persona', async ({ page }) => {
  await pesos()
  await insert('accounts', { name: 'Cuenta de Beto', type: 'debito', initial_balance: 1 }, BETO)
  await signIn(page, ANA)
  await page.goto('/cuentas')
  await expect(page.getByText('Nómina').first()).toBeVisible()
  await expect(page.getByText('Cuenta de Beto')).toHaveCount(0)
})

test('la moneda principal se conserva al volver a abrir', async ({ page }) => {
  await signIn(page)
  await page.goto('/configuracion')
  const currency = page.getByRole('combobox').first()
  for (const choice of ['USD', 'MXN']) {
    await currency.selectOption(choice)
    await expect(page.getByText('Moneda actualizada').last()).toBeVisible()
    await page.reload()
    await expect(currency).toHaveValue(choice)
  }
})

test('editar una tarjeta conserva su límite', async ({ page }) => {
  await insert('accounts', { name: 'Tarjeta', type: 'credito', initial_balance: -1000, credit_limit: 10000 })
  await signIn(page)
  await page.goto('/cuentas')
  await page.getByText('Tarjeta', { exact: true }).click()
  await expect(page.getByLabel('Límite de crédito')).toHaveValue('10000')
  await save(page, 'Guardar cambios')
  await expect(page.getByText('Cuenta actualizada')).toBeVisible()
  await expectBalance(page, 'Tarjeta', 'Disponible $9,000.00')
})

test('una tarjeta puede deber más que su límite y seguir recibiendo cargos', async ({ page }) => {
  await signIn(page)
  await page.goto('/cuentas')
  await page.getByRole('button', { name: 'Nueva cuenta' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nombre').fill('Tarjeta')
  await dialog.getByLabel('Tipo').selectOption('credito')
  await dialog.getByLabel('Límite de crédito').fill('10000')
  await dialog.getByLabel('Lo que debes hoy').fill('11500')
  await save(page, 'Crear cuenta')
  await expect(page.getByText('Cuenta creada')).toBeVisible()
  await expectBalance(page, 'Tarjeta', 'Pasas tu límite por $1,500.00')

  await page.getByRole('button', { name: 'Nuevo movimiento' }).click()
  await dialog.locator('input[inputmode=decimal]').fill('300')
  await expect(dialog.getByText('Pasas tu límite por $1,800.00')).toBeVisible()
  await dialog.getByLabel('Descripción').fill('Intereses')
  await save(page, 'Guardar')
  await expect(page.getByText('Gasto guardado')).toBeVisible()
  await expectBalance(page, 'Tarjeta', '-$11,800.00')
})

test('registrar un gasto baja el saldo y cuenta en su presupuesto', async ({ page }) => {
  await pesos()
  const food = await insert('categories', { name: 'Supermercado', type: 'gasto', color: '#A7645C' })
  await insert('budgets', { category_id: food, amount: 1000 })
  await signIn(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click()
  await page.getByRole('dialog').locator('input[inputmode=decimal]').fill('250.50')
  await page.getByRole('dialog').getByText('Supermercado').click()
  await save(page, 'Guardar')
  await expect(page.getByText('Gasto guardado')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,749.50')
  await page.goto('/presupuestos')
  await expect(page.getByText('Quedan $750')).toBeVisible()
})

test('Inicio muestra los presupuestos con más movimientos del mes', async ({ page }) => {
  const account = await pesos()
  const usage = { Renta: [900], Café: [40, 40, 40], Ropa: [], Súper: [200, 200] }
  for (const [name, amounts] of Object.entries(usage)) {
    const category_id = await insert('categories', { name, type: 'gasto', color: '#A7645C' })
    await insert('budgets', { category_id, amount: 1000 })
    for (const amount of amounts)
      await insert('movements', { account_id: account, category_id, type: 'gasto', amount, date: '2026-12-10' })
  }
  await signIn(page)
  await page.goto('/')
  await expect(page.getByRole('progressbar')).toHaveCount(3)
  const labels = await page
    .getByRole('progressbar')
    .evaluateAll((bars) => bars.map((bar) => bar.getAttribute('aria-label')))
  expect(labels).toEqual(['Café: gastado', 'Súper: gastado', 'Renta: gastado'])
})

test('una etiqueta se guarda, se vuelve a ver y se puede buscar', async ({ page }) => {
  await pesos()
  await signIn(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[inputmode=decimal]').fill('300')
  await dialog.getByLabel('Descripción').fill('Cena')
  await dialog.getByRole('button', { name: 'Agregar nota, etiquetas o foto' }).click()
  await dialog.getByLabel('Nota').fill('Ana me debe la mitad')
  await dialog.getByLabel('Etiquetas').fill('Viaje, #oaxaca')
  await save(page, 'Guardar')
  await expect(page.getByText('Gasto guardado')).toBeVisible()

  await page.goto('/movimientos')
  await page.getByRole('searchbox').fill('oaxaca')
  await page.getByText('Cena').click()
  await expect(dialog.getByLabel('Nota')).toHaveValue('Ana me debe la mitad')
  await expect(dialog.getByLabel('Etiquetas')).toHaveValue('viaje, oaxaca')
  await dialog.getByRole('button', { name: 'viaje', exact: true }).click()
  await save(page, 'Guardar')
  await expect(page.getByText('#viaje')).toHaveCount(0)
  await expect(page.getByText('#oaxaca')).toBeVisible()
})

test('la foto del comprobante se guarda, se vuelve a ver y se quita', async ({ page }) => {
  // Storage no existe en la base de pruebas: aquí se guardan las fotos en memoria.
  const photos = new Map<string, Buffer>()
  await page.route(`${API_URL}/storage/v1/object/**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/storage/v1/object/', '')
    if (request.method() === 'DELETE') {
      for (const name of request.postDataJSON().prefixes) photos.delete(`comprobantes/${name}`)
      return route.fulfill({ json: [] })
    }
    if (request.method() === 'GET') {
      const photo = photos.get(path.replace('sign/', ''))
      return photo ? route.fulfill({ body: photo, contentType: 'image/jpeg' }) : route.fulfill({ status: 404 })
    }
    if (path.startsWith('sign/')) return route.fulfill({ json: { signedURL: `/object/${path}?token=x` } })
    const body = request.postDataBuffer()!
    photos.set(path, body.subarray(body.indexOf(Buffer.from([0xff, 0xd8, 0xff]))))
    return route.fulfill({ json: { Id: '1', Key: path } })
  })

  await pesos()
  await signIn(page)
  await page.goto('/')
  const photo = await page.screenshot()
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[inputmode=decimal]').fill('300')
  await dialog.getByLabel('Descripción').fill('Cena')
  await dialog.getByRole('button', { name: 'Agregar nota, etiquetas o foto' }).click()
  await dialog
    .getByLabel('Foto del comprobante')
    .setInputFiles({ name: 'ticket.png', mimeType: 'image/png', buffer: photo })
  await expect(dialog.getByAltText('Comprobante', { exact: true })).toBeVisible()
  await save(page, 'Guardar')
  await expect(page.getByText('Gasto guardado')).toBeVisible()
  expect([...photos.keys()][0]).toMatch(new RegExp(`^comprobantes/${ANA}/`))

  await page.goto('/movimientos')
  await page.getByText('Cena').click()
  const saved = dialog.getByAltText('Ver comprobante')
  await expect(saved).toHaveJSProperty('complete', true)
  await expect(saved).not.toHaveJSProperty('naturalWidth', 0)
  await dialog.getByRole('button', { name: 'Quitar foto' }).click()
  await save(page, 'Guardar')
  await expect.poll(() => photos.size).toBe(0)
  await page.getByText('Cena').click()
  await expect(dialog.getByRole('button', { name: 'Agregar nota, etiquetas o foto' })).toBeVisible()
})

test('un traspaso entre monedas mueve cada saldo en la suya', async ({ page }) => {
  await pesos()
  await insert('accounts', { name: 'Dólares', type: 'ahorro', currency: 'USD', initial_balance: 0 })
  await signIn(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Traspaso').click()
  await dialog.locator('input[inputmode=decimal]').first().fill('1000')
  await dialog.getByLabel('Sale de').selectOption({ label: 'Nómina' })
  await dialog.getByLabel('Llega a').selectOption({ label: 'Dólares' })
  await expect(dialog.getByLabel('Llega en USD')).toHaveValue('50.00') // propuesto con el tipo de cambio
  await dialog.getByLabel('Llega en USD').fill('48.75')
  await save(page, 'Guardar')
  await expect(page.getByText('Traspaso guardado')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,000.00')
  await expectBalance(page, 'Dólares', '48.75')
})

test('una suscripción no se paga dos veces desde dos pantallas', async ({ page, context }) => {
  const account = await pesos()
  await insert('subscriptions', {
    name: 'Netflix',
    amount: 249,
    frequency: 'mensual',
    next_payment_date: '2026-12-21',
    account_id: account,
  })
  const other = await context.newPage()
  await prepare(other)
  for (const screen of [page, other]) {
    await signIn(screen)
    await screen.goto('/suscripciones')
    await screen.getByRole('button', { name: 'Registrar pago de Netflix' }).click()
  }
  await save(page, 'Registrar pago')
  await expect(page.getByText('Pago registrado')).toBeVisible()
  await save(other, 'Registrar pago')
  await expect(other.getByText('El pago ya estaba registrado.')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,751.00')
})

test('una suscripción del día 31 regresa al 31 después de febrero', async ({ page }) => {
  await pesos()
  await signIn(page)
  await page.goto('/suscripciones')
  await page.getByRole('button', { name: 'Nueva', exact: true }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Servicio').fill('Renta')
  await sheet.getByLabel('Monto').fill('100')
  await sheet.locator('input[type=date]').fill('2027-01-31')
  await save(page, 'Crear suscripción')
  for (const date of ['2027-02-28', '2027-03-31']) {
    await page.getByRole('button', { name: 'Registrar pago de Renta' }).click()
    await save(page, 'Registrar pago')
    await page.getByText('Renta', { exact: true }).click()
    await expect(sheet.locator('input[type=date]')).toHaveValue(date)
    await save(page, 'Guardar cambios')
    await expect(sheet).toHaveCount(0)
  }
})

test('pagar una deuda baja lo que falta y el saldo', async ({ page }) => {
  const account = await pesos()
  await insert('debts', {
    name: 'Celular',
    total_amount: 6000,
    monthly_payment: 500,
    next_due_date: '2026-12-30',
    account_id: account,
  })
  await signIn(page)
  await page.goto('/deudas')
  await page.getByRole('button', { name: 'Registrar pago de Celular' }).click()
  await save(page, 'Registrar pago')
  await expect(page.getByText('Faltan $5,500 de $6,000')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,500.00')
})

test('una compra a meses dentro de una tarjeta baja lo que se debe en ella', async ({ page }) => {
  await pesos()
  await insert('accounts', { name: 'Tarjeta', type: 'credito', initial_balance: -3000 })
  await signIn(page)
  await page.goto('/deudas')
  await page.getByRole('button', { name: 'Nueva deuda' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('¿Qué debes?').fill('Reloj')
  await dialog.getByLabel('Total').fill('3000')
  await dialog.getByLabel('Pago al mes').fill('1000')
  await dialog.getByLabel('¿Está dentro de una tarjeta?').selectOption('Tarjeta')
  await save(page, 'Crear deuda')
  const pay = page.getByRole('button', { name: 'Registrar pago de Reloj' })
  await pay.click()
  await save(page, 'Registrar pago')
  await expect(page.getByText('Faltan $2,000 de $3,000')).toBeVisible()

  // Pagado junto con toda la tarjeta: baja la deuda sin mover las cuentas otra vez.
  await expect(dialog).toHaveCount(0)
  await pay.click()
  await dialog.getByText('Con toda la tarjeta').click()
  await save(page, 'Registrar pago')
  await expect(page.getByText('Faltan $1,000 de $3,000')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,000.00')
  await expectBalance(page, 'Tarjeta', '-$2,000.00')
})

test('una tarjeta con corte y pago dice cuánto tocará pagar', async ({ page }) => {
  const payroll = await pesos()
  const card = await insert('accounts', { name: 'Tarjeta', type: 'credito', initial_balance: -13000 })
  await insert('movements', { account_id: card, type: 'gasto', amount: 500, date: '2026-12-18' }) // después del corte
  await insert('debts', {
    name: 'Reloj',
    total_amount: 10000,
    monthly_payment: 1000,
    next_due_date: '2026-12-26',
    account_id: payroll,
    card_id: card,
  })
  await signIn(page)
  await page.goto('/cuentas')
  await page.getByText('Tarjeta', { exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Día de corte').selectOption('16')
  await save(page, 'Guardar cambios')
  await expect(dialog.getByText('Elige el día de corte y también el de pago.')).toBeVisible()
  await dialog.getByLabel('Día de pago').selectOption('26')
  await save(page, 'Guardar cambios')
  await expect(page.getByText('Pagarás cerca de $4,000 el 26 dic')).toBeVisible()
  await expect(dialog).toHaveCount(0)

  await page.getByText('Tarjeta', { exact: true }).click()
  await expect(dialog.getByText('$4,000.00')).toBeVisible()
  await expect(dialog.getByText('Incluye la mensualidad de Reloj.')).toBeVisible()

  // La mensualidad ya va en el pago de la tarjeta: no se repite.
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Tarjeta En 5 días · aproximado $4,000.00' })).toBeVisible()
  await expect(page.getByText('Reloj')).toHaveCount(0)
  await page.goto('/calendario')
  await page.getByRole('button', { name: 'Mes siguiente' }).click()
  await expect(page.getByRole('link', { name: /Tarjeta .*\$1,500\.00/ })).toBeVisible()
})

test('una tarjeta se marca como pagada aunque falte una parte', async ({ page }) => {
  await insert('accounts', { name: 'Tarjeta', type: 'credito', initial_balance: -2500, cutoff_day: 16, due_day: 26 })
  await signIn(page)
  await page.goto('/')
  await page.getByRole('link', { name: 'Tarjeta En 5 días · aproximado $2,500.00' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Ya pagué este mes' }).click()
  await expect(dialog.getByText('Pago del 26 dic listo')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Pagarás cerca de $2,500 el 26 ene')).toBeVisible()
  await expectBalance(page, 'Tarjeta', '-$2,500.00')
  await page.goto('/')
  await expect(page.getByText('Últimos movimientos')).toBeVisible()
  await expect(page.getByText('Debes en tarjetas')).toBeVisible()
  await expect(page.getByText('Próximos pagos')).toHaveCount(0)

  await page.goto('/cuentas')
  await page.getByText('Tarjeta', { exact: true }).click()
  await dialog.getByRole('button', { name: 'Desmarcar' }).click()
  await expect(dialog.getByRole('button', { name: 'Ya pagué este mes' })).toBeVisible()
})

test('un abono a una tarjeta no cuenta como ingreso y se puede pasar a traspaso', async ({ page }) => {
  const payroll = await pesos()
  const card = await insert('accounts', { name: 'Tarjeta', type: 'credito', initial_balance: -3000 })
  const income = { type: 'ingreso', date: '2026-12-20' }
  await insert('movements', { ...income, account_id: payroll, amount: 700, description: 'Quincena' })
  await insert('movements', { ...income, account_id: card, amount: 1500 })
  await signIn(page)
  await page.goto('/movimientos')
  await expect(page.getByRole('definition').first()).toHaveText('$700')

  // Si lo pagó otra persona se queda así: baja la tarjeta y ninguna otra cuenta.
  await expectBalance(page, 'Tarjeta', '-$1,500.00')
  await expectBalance(page, 'Nómina', '$5,700.00')

  await page.goto('/movimientos')
  await page.getByText('Abono a tarjeta').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Pasar a traspaso' }).click()
  await expect(dialog.getByLabel('Sale de')).toHaveValue(payroll)
  await expect(dialog.getByLabel('Llega a')).toHaveValue(card)
  await save(page, 'Guardar')
  await expect(page.getByText('Traspaso guardado')).toBeVisible()
  await expectBalance(page, 'Nómina', '$4,200.00')
  await expectBalance(page, 'Tarjeta', '-$1,500.00')
})

test('apartar dinero en un ahorro lo descuenta de la cuenta', async ({ page }) => {
  await pesos()
  const goal = await insert('goals', { name: 'Viaje', target_amount: 2000 })
  await signIn(page)
  await page.goto(`/ahorros/${goal}`)
  await page.getByRole('button', { name: 'Apartar o retirar' }).click()
  await page.getByRole('dialog').getByLabel('Monto').fill('800')
  await save(page, 'Apartar')
  await expect(page.getByText('Buen trabajo. Dinero apartado')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,200.00')
})

test('importar un archivo del banco y deshacerlo', async ({ page }) => {
  await pesos({ created_at: '2026-11-01T12:00:00Z' })
  await signIn(page)
  await page.goto('/importar')
  const csv = 'Fecha,Descripción,Monto\n2026-12-01,Café,-45.50\n2026-12-02,Depósito,1200\n'
  await page
    .getByLabel('Archivo del banco')
    .setInputFiles({ name: 'banco.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await page.getByRole('button', { name: 'Importar 2', exact: true }).click()
  await expect(page.getByText('Se importaron 2 movimientos')).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Importación deshecha')).toBeVisible()

  await expectBalance(page, 'Nómina', '$5,000.00')
})

test('importar un estado de cuenta en PDF sin repetir lo anotado', async ({ page }) => {
  const nomina = await pesos({ bank: 'bbva', created_at: '2026-11-01T12:00:00Z' })
  await insert('accounts', { name: 'Tarjeta Nu', type: 'credito', bank: 'nu' })
  await insert('movements', { account_id: nomina, type: 'gasto', amount: 80, date: '2026-12-01', description: 'Café' })
  await signIn(page)

  const pdf = new jsPDF({ unit: 'pt' })
  pdf.setFontSize(8)
  const rows: [number, string][][] = [
    [[40, 'BBVA Estado de cuenta']],
    [
      [40, 'FECHA'],
      [100, 'DESCRIPCION'],
      [380, 'CARGOS'],
      [450, 'ABONOS'],
    ],
    [
      [40, '03/DIC'],
      [100, 'CAFETERIA CENTRO'],
      [390, '80.00'],
    ],
    [
      [40, '04/DIC'],
      [100, 'SPEI ENVIADO NUBANK'],
      [385, '1,000.00'],
    ],
    [[100, '0412260pago tarjeta Referencia 0000000001']],
    [
      [40, '05/DIC'],
      [100, 'DEPOSITO'],
      [460, '200.00'],
    ],
  ]
  rows.forEach((cells, index) => cells.forEach(([x, text]) => pdf.text(text, x, 40 + index * 14)))

  await page.goto('/importar')
  await page.getByLabel('Archivo del banco').setInputFiles({
    name: 'estado.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(pdf.output('arraybuffer')),
  })
  await expect(page.getByLabel('¿De qué cuenta son?')).toHaveValue(nomina)
  await expect(page.getByText('1 ya lo tienes')).toBeVisible()
  await page.getByRole('button', { name: /¿Fue a Tarjeta Nu\?/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Listo' }).click()
  await expect(page.getByText('De Nómina a Tarjeta Nu')).toBeVisible()
  await page.getByRole('button', { name: 'Importar 2', exact: true }).click()
  await expect(page.getByText('Se importaron 2 movimientos')).toBeVisible()

  await expectBalance(page, 'Nómina', '$4,120.00')
})

test('exportar los movimientos a CSV', async ({ page }) => {
  const account = await pesos()
  await insert('movements', {
    account_id: account,
    type: 'gasto',
    amount: 95,
    description: 'Café',
    date: '2026-12-20',
  })
  await signIn(page)
  await page.goto('/exportar')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /CSV/ }).click()
  const content = await readFile(await (await download).path(), 'utf8')
  expect(content).toContain('Café')
  expect(content).toContain('-95.00')
})

test('el calendario muestra los pagos del mes y crea los recordatorios', async ({ page }) => {
  const account = await pesos()
  const service = { amount: 249, frequency: 'mensual', account_id: account }
  await insert('subscriptions', { ...service, name: 'Netflix', next_payment_date: '2026-12-23' })
  await insert('debts', {
    name: 'Celular',
    total_amount: 1200,
    monthly_payment: 500,
    next_due_date: '2026-12-30',
    account_id: account,
  })
  await signIn(page)
  await page.goto('/calendario')
  await expect(page.getByText('$749.00')).toBeVisible()
  await page.getByRole('button', { name: 'Miércoles, 23 de diciembre, 1 pago' }).click()
  await expect(page.getByText('Celular')).toHaveCount(0)

  // En febrero la deuda termina con un pago menor.
  await page.getByRole('button', { name: 'Mes siguiente' }).click()
  await page.getByRole('button', { name: 'Mes siguiente' }).click()
  await expect(page.getByText('$449.00')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Agregar a mi calendario' }).click()
  const content = await readFile(await (await download).path(), 'utf8')
  expect(content).toContain('SUMMARY:Pagar Netflix')
  expect(content).toContain('COUNT=3')
})

test('una categoría sugiere su icono, se puede cambiar y se ve en los movimientos', async ({ page }) => {
  await pesos()
  await signIn(page)
  await page.goto('/categorias')
  await page.getByRole('button', { name: 'Crear una propia' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nombre').fill('Ropa')
  await dialog.getByRole('button', { name: 'Ropa Sugerido por el nombre' }).click()
  await dialog.getByRole('button', { name: 'Estrella' }).click()
  await expect(dialog.getByRole('button', { name: 'Estrella Elegido por ti' })).toBeVisible()
  await save(page, 'Crear categoría')
  await expect(page.getByText('Categoría creada')).toBeVisible()

  await page.getByRole('button', { name: 'Nuevo movimiento' }).click()
  await dialog.locator('input[inputmode=decimal]').fill('300')
  await dialog.getByRole('button', { name: 'Ropa', exact: true }).click()
  await save(page, 'Guardar')
  await expect(page.getByText('Gasto guardado')).toBeVisible()
  await page.goto('/movimientos')
  const row = page.getByRole('listitem').filter({ hasText: 'Ropa' })
  await expect(row.locator('.lucide-star')).toBeVisible()
  await expect(row.locator('.lucide-arrow-up-right')).toBeVisible()

  // Volver al sugerido deja que el icono siga al nombre.
  await page.goto('/categorias')
  await page.getByRole('button', { name: 'Ropa' }).click()
  await dialog.getByRole('button', { name: 'Estrella Elegido por ti' }).click()
  await dialog.getByRole('button', { name: 'Usar el sugerido' }).click()
  await dialog.getByLabel('Nombre').fill('Viajes')
  await save(page, 'Guardar cambios')
  await expect(page.getByText('Categoría actualizada')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Viajes' }).locator('.lucide-plane')).toBeVisible()
})

const canvasColor = (page: Page) =>
  page.evaluate<string>(`getComputedStyle(document.documentElement).getPropertyValue('--color-canvas')`)

test('cada persona tiene sus colores, en claro y en oscuro', async ({ page, browser }) => {
  await signIn(page, ANA)
  await page.goto('/configuracion/colores')
  await expect(page.getByRole('button', { name: 'Original' })).toHaveAttribute('aria-pressed', 'true')
  const neutral = await canvasColor(page)

  const saved = page.waitForResponse((response) => response.url().includes('user_settings') && response.ok())
  await page.getByRole('button', { name: 'Lavanda' }).click()
  expect(await canvasColor(page)).toBe('#eeeafc')
  await saved
  await page.getByText('Oscuro', { exact: true }).click()
  const dark = await canvasColor(page)
  expect(['#eeeafc', '#1b1917']).not.toContain(dark)

  // Al volver a abrir ya están puestos, antes de que responda la cuenta.
  await page.route(`${API_URL}/rest/v1/user_settings*`, () => undefined)
  await page.reload()
  expect(await canvasColor(page)).toBe(dark)

  // En otro dispositivo llegan desde la cuenta; otra persona sigue con los neutros.
  for (const [userId, expected] of [
    [ANA, '#eeeafc'],
    [BETO, neutral],
  ]) {
    const context = await browser.newContext()
    const other = await context.newPage()
    await prepare(other)
    await signIn(other, userId)
    const loaded = other.waitForResponse((response) => response.url().includes('user_settings'))
    await other.goto('http://localhost:5199/configuracion')
    await loaded
    await expect.poll(() => canvasColor(other)).toBe(expected)
    await context.close()
  }
})

test('se puede elegir cualquier color y volver a los de siempre', async ({ page }) => {
  await signIn(page)
  await page.goto('/configuracion/colores')
  const neutral = await canvasColor(page)
  await page.getByLabel('Fondo').fill('#ffd6e7')
  expect(await canvasColor(page)).toBe('#ffd6e7')
  await page.getByRole('button', { name: 'Original' }).click()
  expect(await canvasColor(page)).toBe(neutral)
})

test('si los colores no se guardan, regresan los de antes', async ({ page }) => {
  await signIn(page)
  await page.goto('/configuracion/colores')
  const neutral = await canvasColor(page)
  await page.route(`${API_URL}/rest/v1/user_settings*`, (route) => route.abort())
  await page.getByRole('button', { name: 'Menta' }).click()
  await expect(page.getByText(/No se pudieron guardar|conexión/)).toBeVisible()
  expect(await canvasColor(page)).toBe(neutral)
})

// Lo que hace la automatización de Atajos: sin sesión, solo con la clave.
async function payWithPhone(clave: string, monto: string, comercio: string, tarjeta: string): Promise<string> {
  const response = await fetch(`${API_URL}/rpc/register_wallet_payment`, {
    method: 'POST',
    headers: { apikey: 'pruebas', 'content-type': 'application/json' },
    body: JSON.stringify({ clave, monto, comercio, tarjeta }),
  })
  return response.text()
}

test('los pagos con Apple Pay se anotan solos', async ({ page }) => {
  await insert('accounts', { name: 'Azul', type: 'credito', initial_balance: -100 })
  await signIn(page)
  await page.goto('/configuracion')
  await page.getByRole('link', { name: 'Pagos con Apple Pay' }).click()
  await page.getByRole('button', { name: 'Conectar mi iPhone' }).click()
  const key = await page.getByText(/^[0-9a-f]{32}$/).innerText()

  // La primera vez, Contas no sabe qué cuenta es esa tarjeta.
  expect(await payWithPhone(key, '$85.50', 'Oxxo', 'BBVA Azul')).toContain('Abre Contas')
  expect(await payWithPhone(key, '$14.50', 'Metro', 'BBVA Azul')).toContain('Abre Contas')
  expect(await payWithPhone(key, 'USD 10.00', 'Hotel', 'BBVA Azul')).toContain('Abre Contas')
  await page.goto('/importar')
  await expect(page.getByText('Complétalos antes, para no repetirlos')).toBeVisible()
  await page.goto('/')
  await page.getByRole('link', { name: '3 pagos por completar' }).click()
  await page.getByRole('button', { name: /Oxxo/ }).click()
  await page.getByRole('dialog').getByRole('combobox').selectOption({ label: 'Azul' })
  await save(page, 'Anotar gasto')
  await expect(page.getByText('Se anota en Azul')).toBeVisible()

  // Queda el de otra moneda, que pide lo que cobró el banco.
  await expect(page.getByRole('button', { name: /Oxxo|Metro/ })).toHaveCount(0)
  await page.getByRole('button', { name: /Hotel/ }).click()
  await save(page, 'Anotar gasto')
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Escribe un monto')
  await page.getByLabel('Lo que te cobraron en MXN').fill('200')
  await save(page, 'Anotar gasto')
  await expect(page.getByText('Por completar')).toHaveCount(0)

  // Desde ahora entra directo.
  expect(await payWithPhone(key, '$1,000.00', 'Súper', 'BBVA Azul')).toBe('Anotado: Súper, $1,000.00 en Azul')
  await expectBalance(page, 'Azul', '-$1,400.00')
})

test('al desconectar Apple Pay la clave deja de servir', async ({ page }) => {
  await signIn(page)
  await page.goto('/configuracion/apple-pay')
  await page.getByRole('button', { name: 'Conectar mi iPhone' }).click()
  const key = await page.getByText(/^[0-9a-f]{32}$/).innerText()
  await page.getByRole('button', { name: 'Desconectar' }).click()
  await save(page, 'Desconectar')
  await expect(page.getByRole('button', { name: 'Conectar mi iPhone' })).toBeVisible()
  expect(await payWithPhone(key, '$10.00', 'Oxxo', 'BBVA')).toContain('no reconoce la clave')
})
