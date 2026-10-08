import { useEffect, useState } from 'react'
export function useContent(fn, deps = []) {
  const [s, set] = useState({ data: undefined, loading: true, error: null })
  useEffect(() => { let on = true; set((x) => ({ ...x, loading: true })); fn().then((data) => on && set({ data, loading: false, error: null })).catch((error) => on && set({ data: null, loading: false, error })); return () => { on = false } }, deps)
  return s
}
