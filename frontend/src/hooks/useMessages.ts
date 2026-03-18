import { useQuery } from '@tanstack/react-query'
import { useHITLClientStore } from '@/stores/hitlClientStore'

export const useMessages = (conversationId: string | undefined) => {
  const client = useHITLClientStore((s) => s.client)

  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: async () => {
      if (!client || !conversationId) throw new Error('Missing requirements')

      // Get pre-escalation history
      const { hitlMessageHistory } = await client.getConversationHistory({
        conversationId,
      })

      // Get current messages
      const { messages } = await client.listConversationMessages({
        conversationId,
      })

      // Combine and sort by timestamp
      return [...hitlMessageHistory, ...messages.reverse()]
    },
    enabled: !!client && !!conversationId,
  })
}
