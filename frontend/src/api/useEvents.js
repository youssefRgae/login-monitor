import { useQuery } from '@tanstack/react-query'
import { fetchAccounts, fetchEvents, usesSyntheticData } from './events.js'
import { useDetectionRule } from './useDetectionRule.js'

function newestFirst(events) {
  return [...events].sort(
    (a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at),
  )
}

function flaggedFirst(accounts) {
  return [...accounts].sort((a, b) => (
    Number(b.flagged) - Number(a.flagged) || a.username.localeCompare(b.username)
  ))
}

/** Sign-in events, newest first. */
export function useEvents() {
  const { data: rule } = useDetectionRule()
  return useQuery({
    queryKey: usesSyntheticData ? ['events', rule] : ['events'],
    enabled: !usesSyntheticData || Boolean(rule),
    queryFn: ({ signal }) => fetchEvents({ signal, rule }),
    select: newestFirst,
    staleTime: 30_000,
  })
}

export function useAccounts() {
  const { data: rule } = useDetectionRule()
  return useQuery({
    queryKey: usesSyntheticData ? ['accounts', rule] : ['accounts'],
    enabled: !usesSyntheticData || Boolean(rule),
    queryFn: ({ signal }) => fetchAccounts({ signal, rule }),
    staleTime: 30_000,
    select: flaggedFirst,
  })
}
