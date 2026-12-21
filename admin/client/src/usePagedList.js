import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'

/**
 * One page at a time of a list the server pages and searches, from
 * GET `${path}/page`. `items` is null until the first page arrives.
 */
export function usePagedList(path, onError) {
  const [query, setQuery] = useState({ page: 1, search: '' })
  const [result, setResult] = useState(null)
  // What to ask for next, up to date before the next render.
  const wanted = useRef(query)
  const latest = useRef(0)

  const ask = useCallback((next) => {
    wanted.current = next
    setQuery(next)
  }, [])

  const reload = useCallback(async () => {
    const call = ++latest.current
    const { data } = await api.get(`${path}/page`, { params: wanted.current })
    // Something else was asked for meanwhile, so this answer is out of date.
    if (call !== latest.current) return
    // Removing the only record on the last page leaves that page empty.
    if (!data.items.length && data.page > 1) {
      ask({ ...wanted.current, page: Math.max(data.totalPages, 1) })
      return
    }
    setResult(data)
  }, [path, ask])

  useEffect(() => {
    reload().catch(onError)
  }, [query, reload, onError])

  return {
    items: result?.items ?? null,
    total: result?.total ?? 0,
    totalPages: result?.totalPages ?? 0,
    page: query.page,
    search: query.search,
    setPage: (page) => ask({ ...wanted.current, page }),
    setSearch: (search) => ask({ page: 1, search }),
    /** Back to the first page with no search, where new records appear. */
    showFirst: () => ask({ page: 1, search: '' }),
    reload,
  }
}
