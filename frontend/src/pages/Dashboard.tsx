import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { useHITLClientStore } from '@/stores/hitlClientStore'
import { useHitlClient } from '@/hooks/useHitlClient'
import { ConversationList } from '@/components/ConversationList'
import { HITLChat } from '@/components/HITLChat'
import { ConversationDetails } from '@/components/ConversationDetails'
import { LogOut, Loader2, AlertCircle, User, ChevronRight, ChevronLeft } from 'lucide-react'

interface Conversation {
  id: string
  status: string
  assignee?: {
    id: string
    workspaceMemberId?: string
  } | null
  requester?: {
    id: string
    name?: string
  } | null
  updatedAt: string
  createdAt: string
  tags?: Record<string, string>
}

export const Dashboard = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const { client, workspaceMemberId, isInitializing, error } = useHitlClient()
  const reset = useHITLClientStore((s) => s.reset)

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [selectedUserName, setSelectedUserName] = useState<string | undefined>(undefined)
  const [showDetails, setShowDetails] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleSelectConversation = (conversation: Conversation, userName?: string) => {
    setSelectedConversation(conversation)
    setSelectedUserName(userName)
  }

  const handleLogout = () => {
    logout()
    reset()
    navigate('/login')
  }

  const handleAssign = async () => {
    if (!client || !selectedConversation || !workspaceMemberId) return

    setIsUpdating(true)
    try {
      await client.updateConversation({
        conversationId: selectedConversation.id,
        status: 'assigned',
        assignee: { workspaceMemberId },
      })

      // Update local state
      setSelectedConversation((prev) =>
        prev
          ? {
              ...prev,
              status: 'assigned',
              assignee: { id: '', workspaceMemberId },
            }
          : null
      )

      // Refresh conversation list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    } catch (error) {
      console.error('Failed to assign conversation:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleClose = async () => {
    if (!client || !selectedConversation) return

    setIsUpdating(true)
    try {
      await client.updateConversation({
        conversationId: selectedConversation.id,
        status: 'solved',
      })

      // Update local state
      setSelectedConversation((prev) => (prev ? { ...prev, status: 'solved' } : null))

      // Refresh conversation list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    } catch (error) {
      console.error('Failed to close conversation:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  const isAssignedToMe = selectedConversation?.assignee?.workspaceMemberId === workspaceMemberId
  const isOpen = selectedConversation && ['pending', 'assigned'].includes(selectedConversation.status)

  // Sync selected conversation with query data
  useEffect(() => {
    if (selectedConversation) {
      // Re-fetch conversation details when client changes
    }
  }, [client, selectedConversation?.id])

  if (isInitializing) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-400">Connecting to HITL service...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900 p-4">
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-6 max-w-md text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-white text-lg font-semibold mb-2">Connection Failed</h2>
          <p className="text-red-300 mb-4">{error}</p>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Top Navigation */}
      <header className="h-14 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4">
        <h1 className="text-white font-semibold">HITL Dashboard</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-gray-300">
            <User size={16} />
            <span>{user?.username}</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Conversation List */}
        <div className="w-80 flex-shrink-0 border-r border-gray-700">
          <ConversationList onSelect={handleSelectConversation} selectedId={selectedConversation?.id} />
        </div>

        {/* Main - Chat */}
        <div className="flex-1 flex flex-col min-w-0">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="h-14 px-4 border-b border-gray-700 flex items-center justify-between bg-gray-800">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center flex-shrink-0">
                    <User size={16} className="text-gray-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-white font-medium truncate">
                      {selectedUserName || 'User'}
                    </div>
                    <div className="text-gray-400 text-sm">
                      {isAssignedToMe ? 'Assigned to you' : selectedConversation.assignee ? 'Assigned' : 'Unassigned'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isOpen && !isAssignedToMe && (
                    <button
                      onClick={handleAssign}
                      disabled={isUpdating}
                      className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {isUpdating && <Loader2 size={14} className="animate-spin" />}
                      Assign to Me
                    </button>
                  )}
                  {isOpen && isAssignedToMe && (
                    <button
                      onClick={handleClose}
                      disabled={isUpdating}
                      className="px-4 py-1.5 bg-gray-600 hover:bg-gray-500 text-white rounded transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {isUpdating && <Loader2 size={14} className="animate-spin" />}
                      Close
                    </button>
                  )}
                  <button
                    onClick={() => setShowDetails(!showDetails)}
                    className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                  >
                    {showDetails ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                  </button>
                </div>
              </div>

              {/* Chat Content */}
              <div className="flex-1 flex overflow-hidden">
                <div className="flex-1 min-w-0">
                  <HITLChat conversation={selectedConversation} isAssignedToMe={isAssignedToMe} />
                </div>

                {/* Details Panel */}
                {showDetails && (
                  <div className="w-72 flex-shrink-0 border-l border-gray-700 bg-gray-800 overflow-y-auto">
                    <ConversationDetails conversation={selectedConversation} userName={selectedUserName} />
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <div className="text-lg mb-2">Select a conversation</div>
                <div className="text-sm text-gray-500">Choose a conversation from the list to start chatting</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
