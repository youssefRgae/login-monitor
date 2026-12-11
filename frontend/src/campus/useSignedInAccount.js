import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { signOutOfSystem } from '../api/campus.js'
import { useCampusAccount } from '../api/useCampus.js'

/** Account data for a signed-in page, plus sign-out. `account` is null when signed out. */
export function useSignedInAccount(system) {
  const query = useCampusAccount(system)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOutOfSystem(system)
    } finally {
      queryClient.setQueryData(['campus-account', system], null)
      navigate(`/${system}/sign-in`, { replace: true })
    }
  }

  return { ...query, account: query.data, signOut, signingOut }
}
