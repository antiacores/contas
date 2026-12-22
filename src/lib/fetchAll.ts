// Supabase devuelve como máximo 1,000 filas por consulta y no avisa cuando
// corta la lista. Sin esto, el patrimonio histórico saldría mal al pasar de
// 1,000 movimientos. Pide página por página hasta traerlas todas.
const PAGE_SIZE = 1000

export async function fetchAll<Row>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE_SIZE) return rows
  }
}
