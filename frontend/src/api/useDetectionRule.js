import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchDetectionRule, updateDetectionRule } from './detectionRule.js'
import { usesSyntheticData } from './events.js'

const RULE_QUERY_KEY = ['detection-rule']

export function useDetectionRule() {
  return useQuery({
    queryKey: RULE_QUERY_KEY,
    queryFn: fetchDetectionRule,
    staleTime: usesSyntheticData ? Infinity : 30_000,
  })
}

export function useSaveDetectionRule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateDetectionRule,
    onSuccess: (rule) => {
      queryClient.setQueryData(RULE_QUERY_KEY, rule)
      if (!usesSyntheticData) {
        void queryClient.invalidateQueries({ queryKey: ['events'] })
        void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      }
    },
  })
}
