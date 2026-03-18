import { create } from 'zustand'
import { login, createClient, Client } from '@botpress/hitl-client'
import { useAuthStore } from './authStore'

interface HITLClientState {
  client: Client | null
  workspaceMemberId: string | null
  hitlUserId: string | null  // The HITL user ID for the current agent
  botId: string | null  // Botpress bot ID for fetching user details
  botpressPat: string | null  // Botpress PAT for API calls
  isInitializing: boolean
  error: string | null
  initialize: () => Promise<void>
  reset: () => void
}

export const useHITLClientStore = create<HITLClientState>((set, get) => ({
  client: null,
  workspaceMemberId: null,
  hitlUserId: null,
  botId: null,
  botpressPat: null,
  isInitializing: false,
  error: null,

  initialize: async () => {
    const { client, isInitializing } = get()

    // Already initialized or in progress
    if (client || isInitializing) return

    set({ isInitializing: true, error: null })

    try {
      const authToken = useAuthStore.getState().token

      if (!authToken) {
        throw new Error('Not authenticated')
      }

      // Get Botpress credentials from backend
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      })

      if (!res.ok) {
        throw new Error('Failed to fetch credentials')
      }

      const { botpressPat, webhookId, botId, workspaceMemberId } = await res.json()

      // Initialize HITL client with login
      const loginResponse = await login({
        webhookId,
        accessToken: botpressPat,
        apiUrl: 'https://hitl.botpress.cloud',
      })
      const userKey = loginResponse.key

      const hitlClient = createClient({
        userKey,
        webhookId,
        apiUrl: 'https://hitl.botpress.cloud',
      })

      // Get the HITL user info
      let resolvedWorkspaceMemberId = workspaceMemberId
      let hitlUserId: string | null = null
      try {
        const response = await hitlClient.getUser({} as { 'x-user-key': string })
        const userObj = (response as { user?: { id?: string; workspaceMemberId?: string } }).user
        if (userObj) {
          hitlUserId = userObj.id || null
          if (!resolvedWorkspaceMemberId) {
            resolvedWorkspaceMemberId = userObj.workspaceMemberId
          }
        }
      } catch (e) {
        console.warn('Could not fetch HITL user:', e)
      }

      set({
        client: hitlClient,
        workspaceMemberId: resolvedWorkspaceMemberId,
        hitlUserId,
        botId,
        botpressPat,
        isInitializing: false,
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to initialize HITL client',
        isInitializing: false,
      })
    }
  },

  reset: () => {
    set({
      client: null,
      workspaceMemberId: null,
      hitlUserId: null,
      botId: null,
      botpressPat: null,
      isInitializing: false,
      error: null,
    })
  },
}))
