// El servidor de la demo: contesta en el navegador lo que contestaría Supabase.
//
// La app no sabe que existe. Hace sus consultas de siempre y aquí se responden con las
// tablas de database.ts, así que ninguna consulta sale del dispositivo.
import { DatabaseError, db, deleteRows, FUNCTIONS, insertRow, readTable, type Row } from './database'

export const DEMO_URL = 'https://demo.invalid'
const RATES_URL = 'https://api.frankfurter.dev/v2/rate/'

// Tipos de cambio de ejemplo, en pesos.
const PESOS: Record<string, number> = { MXN: 1, USD: 18, EUR: 21 }

const realFetch = globalThis.fetch.bind(globalThis)

export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init)
  if (request.url.startsWith(RATES_URL)) {
    const [from, to] = request.url.slice(RATES_URL.length).split('/')
    return Response.json({ rate: PESOS[from] / PESOS[to] })
  }
  // Lo demás son archivos de la propia app.
  if (!request.url.startsWith(DEMO_URL)) return realFetch(input, init)

  try {
    return await answer(request)
  } catch (error) {
    if (!(error instanceof DatabaseError)) throw error
    return Response.json({ code: error.code, message: error.message }, { status: 409 })
  }
}

async function answer(request: Request): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url)
  const [, service, , name, functionName] = pathname.split('/')

  if (service === 'auth') {
    if (name === 'logout') return new Response(null, { status: 204 })
    return Response.json({ error_code: 'PT409', msg: 'En la demo no se puede cambiar el acceso' }, { status: 409 })
  }
  if (name === 'rpc') return Response.json(FUNCTIONS[functionName](await request.json()) ?? null)

  switch (request.method) {
    case 'POST': {
      const body: Row | Row[] = await request.json()
      const isUpsert = request.headers.get('prefer')?.includes('merge-duplicates')
      const save = (row: Row) => (isUpsert && updateSettings(row)) || insertRow(name, row)
      return reply(request, (Array.isArray(body) ? body : [body]).map(save))
    }
    case 'PATCH': {
      const changes = await request.json()
      const rows = filterRows(db[name], searchParams)
      rows.forEach((row) => Object.assign(row, changes))
      return reply(request, rows)
    }
    case 'DELETE': {
      const rows = filterRows(db[name], searchParams)
      deleteRows(name, rows)
      return reply(request, rows)
    }
    default: {
      const rows = sortRows(filterRows(readTable(name), searchParams), searchParams.get('order'))
      const from = Number(searchParams.get('offset') ?? 0)
      const limit = Number(searchParams.get('limit') ?? rows.length)
      return reply(request, rows.slice(from, from + limit), rows.length)
    }
  }
}

// Los ajustes son la única tabla que se guarda "crea o cambia": hay una fila por persona.
function updateSettings(input: Row): Row | undefined {
  const saved = db.user_settings.find((row) => row.user_id === input.user_id)
  return saved && Object.assign(saved, input)
}

function reply(request: Request, rows: Row[], total = rows.length): Response {
  const headers = { 'content-range': `*/${total}` }
  if (request.method === 'HEAD') return new Response(null, { headers })

  const select = new URL(request.url).searchParams.get('select') ?? '*'
  // Se copian para que la app no cambie por accidente lo guardado.
  const result = structuredClone(rows.map((row) => withRelated(row, select)))
  if (!request.headers.get('accept')?.includes('pgrst.object')) return Response.json(result, { headers })

  if (result.length === 1) return Response.json(result[0], { headers })
  return Response.json({ code: 'PGRST116', message: 'Se esperaba una sola fila' }, { status: 406 })
}

// "account:accounts(name)" agrega a la fila su cuenta, que se busca por `account_id`.
function withRelated(row: Row, select: string): Row {
  const related = [...select.matchAll(/(\w+):(\w+)[^(]*\(/g)].map(([, alias, table]) => [
    alias,
    db[table].find((other) => other.id === row[`${alias}_id`]) ?? null,
  ])
  return { ...row, ...Object.fromEntries(related) }
}

// Cada filtro llega como `columna=operador.valor`; estos son los que usa la app.
const OPERATORS: Record<string, (value: any, expected: string) => boolean> = {
  eq: (value, expected) => String(value) === expected,
  gte: (value, expected) => value >= expected,
  lte: (value, expected) => value <= expected,
  in: (value, expected) => expected.slice(1, -1).split(',').includes(value),
  not: (value) => value !== null, // solo se usa como not.is.null
}

function matches(row: Row, column: string, filter: string): boolean {
  const dot = filter.indexOf('.')
  return OPERATORS[filter.slice(0, dot)](row[column], filter.slice(dot + 1))
}

const NOT_FILTERS = ['select', 'order', 'offset', 'limit', 'columns', 'on_conflict']

function filterRows(rows: Row[], params: URLSearchParams): Row[] {
  const filters = [...params].filter(([key]) => !NOT_FILTERS.includes(key))
  return rows.filter((row) =>
    filters.every(([key, filter]) => {
      if (key !== 'or') return matches(row, key, filter)
      // "(account_id.eq.1,transfer_account_id.eq.1)": basta con que se cumpla uno.
      return filter
        .slice(1, -1)
        .split(',')
        .some((option) => {
          const dot = option.indexOf('.')
          return matches(row, option.slice(0, dot), option.slice(dot + 1))
        })
    }),
  )
}

// "date.desc,id.asc": si dos filas empatan en la primera columna, decide la siguiente.
function sortRows(rows: Row[], order: string | null): Row[] {
  const columns = (order ?? '').split(',').filter(Boolean)
  return rows.toSorted((a, b) => {
    for (const item of columns) {
      const [column, direction] = item.split('.')
      if (a[column] === b[column]) continue
      return (a[column] < b[column] ? -1 : 1) * (direction === 'desc' ? -1 : 1)
    }
    return 0
  })
}
