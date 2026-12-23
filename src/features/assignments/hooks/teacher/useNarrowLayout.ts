import { useEffect, useState } from 'react'

/** True while the viewport is at most 920px wide, where the AI form stacks its panes vertically. */
export function useNarrowLayout() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 920px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 920px)')
    const apply = () => setNarrow(query.matches)
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])
  return narrow
}
