// Datos ficticios de la demo. Lucía no existe y ningún monto es de una persona real.
//
// Las fechas se calculan desde hoy, para que siempre haya movimientos recientes y pagos
// por venir, sin importar qué día se abra.
import { addDays, addMonths, today } from '../lib/dates'
import type { Database, Row } from './database'

export const DEMO_USER = {
  id: 'lucia',
  aud: 'authenticated',
  email: 'lucia@example.com',
  user_metadata: { full_name: 'Lucía (demo)' },
  app_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
}

const MONTHS = 6 // meses de historia, con el actual
const VARIATION = [0.94, 1.08, 0.9, 1.12, 0.97, 1] // para que los meses no salgan iguales

const CARD = { cutoff_day: 12, due_day: 2 }
const LAPTOP = { total: 14400, monthly: 1200 }
const LOAN = { total: 6000, monthly: 500, day: 20 }

const cents = (amount: number) => Math.round(amount * 100) / 100

// Lo que se repite cada mes: día, descripción, categoría, monto y cuenta.
const MONTHLY_EXPENSES: [number, string, string, number, string][] = [
  [1, 'Renta', 'renta', 6500, 'nomina'],
  [2, 'Súper de la semana', 'super', 1140.5, 'tarjeta'],
  [3, 'Recarga del metrobús', 'transporte', 200, 'efectivo'],
  [4, 'Café con Mariana', 'cafe', 92, 'efectivo'],
  [6, 'Tacos del viernes', 'restaurantes', 285, 'tarjeta'],
  [8, 'Farmacia', 'salud', 236.4, 'tarjeta'],
  [9, 'Súper de la semana', 'super', 864.2, 'tarjeta'],
  [11, 'Viaje en taxi', 'transporte', 118, 'tarjeta'],
  [13, 'Boletos de cine', 'diversion', 190, 'tarjeta'],
  [14, 'Café para llevar', 'cafe', 58, 'efectivo'],
  [16, 'Súper de la semana', 'super', 978.9, 'tarjeta'],
  [18, 'Comida con el equipo', 'restaurantes', 340, 'tarjeta'],
  [19, 'Croquetas de Pancho', 'mascotas', 520, 'tarjeta'],
  [21, 'Tenis', 'ropa', 890, 'tarjeta'],
  [23, 'Súper de la semana', 'super', 812.75, 'tarjeta'],
  [24, 'Recibo de luz', 'servicios', 385, 'nomina'],
  [25, 'Café y pan', 'cafe', 104, 'efectivo'],
  [27, 'Cena de cumpleaños', 'restaurantes', 460, 'tarjeta'],
]

const CATEGORIES: [string, string, string, string][] = [
  ['nomina', 'Nómina', 'ingreso', '#6F8E72'],
  ['freelance', 'Freelance', 'ingreso', '#8A9AA5'],
  ['renta', 'Renta', 'gasto', '#817768'],
  ['super', 'Supermercado', 'gasto', '#6F8E72'],
  ['restaurantes', 'Restaurantes', 'gasto', '#A7645C'],
  ['cafe', 'Café', 'gasto', '#C69B5B'],
  ['transporte', 'Transporte', 'gasto', '#8A9AA5'],
  ['servicios', 'Servicios', 'gasto', '#C69B5B'],
  ['suscripciones', 'Suscripciones', 'gasto', '#A89D8D'],
  ['diversion', 'Diversión', 'gasto', '#A7645C'],
  ['salud', 'Salud', 'gasto', '#6F8E72'],
  ['mascotas', 'Mascotas', 'gasto', '#A89D8D'],
  ['ropa', 'Ropa', 'gasto', '#8A9AA5'],
]

// Nombre, monto, moneda, día de cobro y cuenta.
const SUBSCRIPTIONS: [string, number, string, number, string][] = [
  ['Internet', 499, 'MXN', 5, 'nomina'],
  ['Música', 129, 'MXN', 10, 'tarjeta'],
  ['Gimnasio', 450, 'MXN', 15, 'tarjeta'],
  ['Películas', 219, 'MXN', 22, 'tarjeta'],
  ['Nube', 3, 'USD', 28, 'dolares'],
]

export function exampleData(now = today()): Database {
  const firstOfMonth = `${now.slice(0, 8)}01`
  const months = VARIATION.map((variation, index) => ({
    start: addMonths(firstOfMonth, index + 1 - MONTHS),
    variation,
  }))

  const movements: Row[] = []
  const add = (date: string, type: string, description: string, amount: number, account: string, extra: Row = {}) => {
    if (date > now) return // lo que todavía no pasa
    movements.push({
      id: `movimiento-${movements.length + 1}`,
      account_id: account,
      transfer_account_id: null,
      category_id: null,
      subscription_id: null,
      debt_id: null,
      type,
      description,
      amount: cents(amount),
      transfer_amount: null,
      note: null,
      tags: [],
      receipt_path: null,
      date,
      created_at: `${date}T12:00:00Z`,
      ...extra,
    })
  }

  const contributions: Row[] = []
  const contribute = (date: string, goal: string, amount: number) => {
    if (date > now) return
    contributions.push({
      id: `aportacion-${contributions.length + 1}`,
      goal_id: goal,
      account_id: 'nomina',
      amount,
      date,
      note: null,
      created_at: `${date}T12:00:00Z`,
    })
  }

  for (const { start, variation } of months) {
    const day = (number: number) => addDays(start, number - 1)
    add(day(1), 'ingreso', 'Quincena', 11500, 'nomina', { category_id: 'nomina' })
    add(day(15), 'ingreso', 'Quincena', 11500, 'nomina', { category_id: 'nomina' })
    add(day(12), 'ingreso', 'Diseño de un logotipo', 1800 * variation, 'nomina', {
      category_id: 'freelance',
      tags: ['freelance'],
    })
    add(day(3), 'transferencia', 'Retiro del cajero', 600, 'nomina', { transfer_account_id: 'efectivo' })
    add(day(17), 'transferencia', 'Compra de dólares', 720, 'nomina', {
      transfer_account_id: 'dolares',
      transfer_amount: 40,
    })
    for (const [number, description, category, amount, account] of MONTHLY_EXPENSES) {
      const varies = !['renta', 'transporte'].includes(category)
      add(day(number), 'gasto', description, varies ? amount * variation : amount, account, { category_id: category })
    }
    SUBSCRIPTIONS.forEach(([name, amount, , number, account], index) =>
      add(day(number), 'gasto', name, amount, account, {
        category_id: 'suscripciones',
        subscription_id: `suscripcion-${index + 1}`,
      }),
    )
    add(day(LOAN.day), 'gasto', 'Préstamo familiar', LOAN.monthly, 'nomina', { debt_id: 'prestamo' })
    contribute(day(16), 'emergencias', 1000)
    contribute(day(16), 'oaxaca', 900)
  }

  // Cada día 2 se paga la tarjeta completa: lo comprado entre los dos últimos cortes y la
  // mensualidad de la laptop.
  const charges = movements.filter((movement) => movement.account_id === 'tarjeta')
  for (const { start } of months) {
    const due = addDays(start, CARD.due_day - 1)
    const cutoff = addDays(addMonths(start, -1), CARD.cutoff_day - 1)
    const previousCutoff = addMonths(cutoff, -1)
    const billed = charges.filter(({ date }) => date > previousCutoff && date <= cutoff)
    const total = billed.reduce((sum, { amount }) => sum + amount, 0)
    if (total > 0) add(due, 'transferencia', 'Pago de la tarjeta', total, 'nomina', { transfer_account_id: 'tarjeta' })
    add(due, 'transferencia', 'Laptop a 12 meses', LAPTOP.monthly, 'nomina', {
      transfer_account_id: 'tarjeta',
      debt_id: 'laptop',
    })
  }

  // La siguiente vez que cae ese día del mes, después de hoy.
  const next = (day: number) => {
    const date = addDays(firstOfMonth, day - 1)
    return date > now ? date : addMonths(date, 1)
  }
  const at = (index: number) => `${months[0].start}T12:00:${String(index).padStart(2, '0')}Z`

  const account = (
    id: string,
    name: string,
    type: string,
    color: string,
    initial_balance: number,
    extra: Row = {},
  ) => ({
    id,
    name,
    type,
    color,
    initial_balance,
    bank: null,
    currency: 'MXN',
    credit_limit: null,
    cutoff_day: null,
    due_day: null,
    paid_through: null,
    created_at: at(0),
    ...extra,
  })

  return {
    accounts: [
      account('nomina', 'Nómina', 'nomina', '#6F8E72', 14200),
      account('tarjeta', 'Tarjeta', 'credito', '#A7645C', -LAPTOP.total, { credit_limit: 30000, ...CARD }),
      account('efectivo', 'Efectivo', 'efectivo', '#C69B5B', 350),
      account('dolares', 'Dólares', 'ahorro', '#8A9AA5', 260, { currency: 'USD' }),
    ].map((row, position) => ({ ...row, position })),
    categories: CATEGORIES.map(([id, name, type, color], position) => ({
      id,
      name,
      type,
      color,
      icon: null,
      position,
      created_at: at(position),
    })),
    budgets: [
      ['super', 4200],
      ['restaurantes', 1000],
      ['cafe', 350],
      ['diversion', 500],
      ['transporte', 400],
    ].map(([category_id, amount], index) => ({
      id: `presupuesto-${index + 1}`,
      category_id,
      amount,
      created_at: at(index),
    })),
    goals: [
      {
        id: 'emergencias',
        name: 'Fondo de emergencia',
        target_amount: 20000,
        target_date: null,
        color: '#6F8E72',
        created_at: at(0),
      },
      {
        id: 'oaxaca',
        name: 'Viaje a Oaxaca',
        target_amount: 9000,
        target_date: addMonths(firstOfMonth, 5),
        color: '#C69B5B',
        created_at: at(1),
      },
    ],
    goal_contributions: contributions,
    subscriptions: SUBSCRIPTIONS.map(([name, amount, currency, day, account_id], index) => ({
      id: `suscripcion-${index + 1}`,
      name,
      amount,
      currency,
      frequency: 'mensual',
      next_payment_date: next(day),
      payment_day: day,
      account_id,
      category_id: 'suscripciones',
      color: '#8A9AA5',
      active: true,
      created_at: at(index),
    })),
    debts: [
      {
        id: 'laptop',
        name: 'Laptop a 12 meses',
        total_amount: LAPTOP.total,
        interest_rate: null,
        monthly_payment: LAPTOP.monthly,
        next_due_date: next(CARD.due_day),
        payment_day: CARD.due_day,
        account_id: 'nomina',
        card_id: 'tarjeta',
        color: '#8A9AA5',
        active: true,
        created_at: at(0),
      },
      {
        id: 'prestamo',
        name: 'Préstamo familiar',
        total_amount: LOAN.total,
        interest_rate: null,
        monthly_payment: LOAN.monthly,
        next_due_date: next(LOAN.day),
        payment_day: LOAN.day,
        account_id: 'nomina',
        card_id: null,
        color: '#A7645C',
        active: true,
        created_at: at(1),
      },
    ],
    // Cada pago de una deuda tiene su movimiento: se arman a partir de ellos.
    debt_payments: movements
      .filter((movement) => movement.debt_id)
      .map(({ id, debt_id, amount, date, created_at }) => ({ id: `pago-${id}`, debt_id, amount, date, created_at })),
    movements,
    user_settings: [],
    wallet_access: [
      { user_id: DEMO_USER.id, key: 'clave-de-ejemplo', last_received_at: `${addDays(now, -1)}T18:00:00Z` },
    ],
    wallet_cards: [{ name: 'Crédito', account_id: 'tarjeta', created_at: at(0) }],
    // Llegaron de una tarjeta nueva: falta decir de qué cuenta son.
    wallet_payments: [
      { id: 'apple-pay-1', card: 'Débito', merchant: 'Cafetería Luna', amount: 74, date: addDays(now, -1) },
      { id: 'apple-pay-2', card: 'Débito', merchant: 'Papelería Punto', amount: 126.5, date: addDays(now, -2) },
    ].map((payment) => ({ ...payment, currency: null, created_at: `${payment.date}T18:00:00Z` })),
  }
}
