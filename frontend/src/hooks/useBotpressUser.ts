import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { useHITLClientStore } from '@/stores/hitlClientStore'

interface BotpressUser {
  id: string
  name?: string
  tags?: Record<string, string>
}

export const useBotpressUser = (userId: string | undefined) => {
  const token = useAuthStore((s) => s.token)
  const botId = useHITLClientStore((s) => s.botId)

  return useQuery({
    queryKey: ['botpress-user', userId],
    queryFn: async (): Promise<BotpressUser | null> => {
      if (!userId || !token || !botId) return null

      const res = await fetch(`/api/botpress/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!res.ok) {
        console.warn('Failed to fetch user:', await res.text())
        return null
      }

      const data = await res.json()
      return data.user as BotpressUser
    },
    enabled: !!userId && !!token && !!botId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: false,
  })
}

// Hook to fetch multiple users at once
export const useBotpressUsers = (userIds: (string | undefined)[]) => {
  const token = useAuthStore((s) => s.token)
  const botId = useHITLClientStore((s) => s.botId)

  const uniqueIds = [...new Set(userIds.filter(Boolean))] as string[]

  return useQuery({
    queryKey: ['botpress-users', uniqueIds.sort().join(',')],
    queryFn: async (): Promise<Map<string, BotpressUser>> => {
      const userMap = new Map<string, BotpressUser>()

      if (!token || !botId || uniqueIds.length === 0) return userMap

      // Fetch users in parallel
      const results = await Promise.allSettled(
        uniqueIds.map(async (userId) => {
          const res = await fetch(`/api/botpress/users/${userId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (!res.ok) return null
          const data = await res.json()
          return { userId, user: data.user as BotpressUser }
        })
      )

      for (const result of results) {
        if (result.status === 'fulfilled' && result.value) {
          userMap.set(result.value.userId, result.value.user)
        }
      }

      return userMap
    },
    enabled: !!token && !!botId && uniqueIds.length > 0,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: false,
  })
}
