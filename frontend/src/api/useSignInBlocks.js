import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addSignInBlock, fetchSignInBlocks, removeSignInBlock } from './signInBlocks.js'

const queryKey = ['sign-in-blocks']

export function useSignInBlocks() {
  return useQuery({ queryKey, queryFn: fetchSignInBlocks })
}

export function useAddSignInBlock() {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: addSignInBlock, onSuccess: () => queryClient.invalidateQueries({ queryKey }) })
}

export function useRemoveSignInBlock() {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: removeSignInBlock, onSuccess: () => queryClient.invalidateQueries({ queryKey }) })
}
