import { useQuery } from '@tanstack/react-query'
import { useHITLClientStore } from '@/stores/hitlClientStore'

export const useConversations = () => {
  const client = useHITLClientStore((s) => s.client)

  return useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      if (!client) throw new Error('HITL client not initialized')
      return client.listConversations({})
    },
    refetchInterval: 5000, // Poll every 5 seconds
    enabled: !!client,
  })
}
