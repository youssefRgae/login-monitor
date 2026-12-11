import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { fetchCampusAccount } from './campus.js'
import { DEMO_DATA_EVENT, DEMO_EVENTS_KEY } from './demoEvents.js'
import { usesSyntheticData } from './events.js'

export function useCampusAccount(system) {
  return useQuery({
    queryKey: ['campus-account', system],
    queryFn: ({ signal }) => fetchCampusAccount({ system, signal }),
    staleTime: Infinity,
  })
}

const SHARED_KEYS = {
  [DEMO_EVENTS_KEY]: [['events'], ['accounts']],
  'login-monitor:sign-in-blocks': [['sign-in-blocks']],
  'login-monitor:detection-rule': [['detection-rule']],
}

/**
 * Keeps the dashboard live in the demo: an attempt on the SIS or LMS in any
 * tab refreshes the events and accounts at once. With the Flask API the
 * dashboard reads fresh data from the server instead.
 */
export function useDemoDataSync() {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!usesSyntheticData) return undefined

    const refresh = (keys) => keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }))
    const onStorage = (event) => {
      if (event.key === null) refresh(Object.values(SHARED_KEYS).flat())
      else if (SHARED_KEYS[event.key]) refresh(SHARED_KEYS[event.key])
    }
    const onLocalChange = () => refresh(SHARED_KEYS[DEMO_EVENTS_KEY])

    window.addEventListener('storage', onStorage)
    window.addEventListener(DEMO_DATA_EVENT, onLocalChange)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(DEMO_DATA_EVENT, onLocalChange)
    }
  }, [queryClient])
}
