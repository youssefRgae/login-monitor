import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addSignInBlock, fetchSignInBlocks, removeSignInBlock } from './signInBlocks.js'

const queryKey = ['sign-in-blocks']

export function useSignInBlocks() {
  return useQuery({ queryKey, queryFn: fetchSignInBlocks })
}

export function useChangeSignInBlocks() {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey })
  const add = useMutation({ mutationFn: addSignInBlock, onSuccess: refresh })
  const remove = useMutation({ mutationFn: removeSignInBlock, onSuccess: refresh })
  return { add, remove }
}
