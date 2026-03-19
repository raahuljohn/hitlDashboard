import { useState } from 'react'
import { useConversations } from '@/hooks/useConversations'
import { useHITLClientStore } from '@/stores/hitlClientStore'
import { useBotpressUsers } from '@/hooks/useBotpressUser'
import { ConversationItem } from './ConversationItem'
import { UserCircle, UserRound, Users, RefreshCw } from 'lucide-react'

type Filter = 'all' | 'me' | 'unassigned'
type Status = 'open' | 'closed'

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
}

interface ConversationListProps {
  onSelect: (conversation: Conversation, userName?: string) => void
  selectedId?: string
}

export const ConversationList = ({ onSelect, selectedId }: ConversationListProps) => {
  const workspaceMemberId = useHITLClientStore((s) => s.workspaceMemberId)
  const botId = useHITLClientStore((s) => s.botId)

  console.log('HITL Store - botId:', botId)
  const [filter, setFilter] = useState<Filter>('unassigned')
  const [status, setStatus] = useState<Status>('open')

  const { data, isLoading, refetch, isRefetching } = useConversations()

  const conversations = (data?.conversations ?? [])
    .filter((c) => {
      const isOpen = ['pending', 'assigned'].includes(c.status)
      return status === 'open' ? isOpen : !isOpen
    })
    .filter((c) => {
      if (filter === 'me') return c.assignee?.workspaceMemberId === workspaceMemberId
      if (filter === 'unassigned') return !c.assignee
      return true
    }) as Conversation[]

  // Count for each filter
  const allConversations = (data?.conversations ?? []).filter((c) => {
    const isOpen = ['pending', 'assigned'].includes(c.status)
    return status === 'open' ? isOpen : !isOpen
  })

  const counts = {
    all: allConversations.length,
    me: allConversations.filter((c) => c.assignee?.workspaceMemberId === workspaceMemberId).length,
    unassigned: allConversations.filter((c) => !c.assignee).length,
  }

  // Fetch user names from Botpress - use hitl#upstream tag if available (original user before HITL)
  const upstreamUserIds = conversations.map((c) => {
    const tags = (c as any).tags || {}
    // hitl#upstream contains the original Botpress user ID (before HITL created a new user)
    return tags['hitl#upstream'] || c.requester?.id
  })
  const { data: userMap, isLoading: isLoadingUsers, error: userError } = useBotpressUsers(upstreamUserIds)

  console.log('Botpress users fetch:', {
    upstreamUserIds,
    userMap: userMap ? Object.fromEntries(userMap) : null,
    isLoadingUsers,
    userError
  })

  return (
    <div className="h-full flex flex-col bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-white font-semibold">Conversations</h2>
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="p-1.5 rounded hover:bg-gray-700 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw size={16} className={isRefetching ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as Filter)}
            className="flex-1 bg-gray-700 text-white rounded px-3 py-1.5 text-sm border border-gray-600 focus:outline-none focus:border-blue-500"
          >
            <option value="unassigned">Unassigned ({counts.unassigned})</option>
            <option value="me">My Inbox ({counts.me})</option>
            <option value="all">All ({counts.all})</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
            className="bg-gray-700 text-white rounded px-3 py-1.5 text-sm border border-gray-600 focus:outline-none focus:border-blue-500"
          >
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Filter indicator */}
      <div className="px-4 py-2 border-b border-gray-700 flex items-center gap-2 text-sm text-gray-400">
        {filter === 'me' && <UserCircle size={16} />}
        {filter === 'unassigned' && <UserRound size={16} />}
        {filter === 'all' && <Users size={16} />}
        <span>
          {filter === 'me' ? 'My Inbox' : filter === 'unassigned' ? 'Unassigned' : 'All'} - {status}
        </span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-gray-400 text-center">Loading conversations...</div>
        ) : conversations.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-gray-400 mb-2">No conversations</div>
            <div className="text-gray-500 text-sm">
              {filter === 'me'
                ? 'Your inbox is empty'
                : filter === 'unassigned'
                  ? 'No unassigned conversations'
                  : 'No conversations to display'}
            </div>
          </div>
        ) : (
          conversations.map((conv) => {
            const tags = (conv as any).tags || {}
            // Use hitl#upstream (original user) to look up in userMap
            const upstreamUserId = tags['hitl#upstream'] || conv.requester?.id
            const botpressUser = upstreamUserId ? userMap?.get(upstreamUserId) : undefined
            console.log('Conversation requester:', {
              id: conv.id,
              requesterId: conv.requester?.id,
              upstreamUserId,
              requesterName: conv.requester?.name,
              tagsUserName: tags?.userName,
              botpressUserName: botpressUser?.name,
              finalName: botpressUser?.name || tags?.userName || conv.requester?.name || 'User'
            })
            const displayName = botpressUser?.name || tags?.userName || conv.requester?.name
            return (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isSelected={selectedId === conv.id}
                onClick={() => onSelect(conv, displayName)}
                userName={displayName}
              />
            )
          })
        )}
      </div>
    </div>
  )
}
