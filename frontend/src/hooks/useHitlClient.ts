import { useEffect } from 'react'
import { useHITLClientStore } from '@/stores/hitlClientStore'

export const useHitlClient = () => {
  const { client, workspaceMemberId, isInitializing, error, initialize } = useHITLClientStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  return {
    client,
    workspaceMemberId,
    isInitializing,
    error,
  }
}
