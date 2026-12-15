// Keep ordered route edits intact even when a table exceeds PostgREST's default limit.
export async function pages<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = []
  const size = 500
  for (let offset = 0; ; offset += size) {
    const { data, error } = await query(offset, offset + size - 1)
    if (error || !data) throw Error('Incomplete transit data')
    rows.push(...data)
    if (data.length < size) return { data: rows, error: null }
  }
}
