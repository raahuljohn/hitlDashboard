import { User, Clock, CheckCircle2 } from 'lucide-react'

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
  description?: string
  tags?: Record<string, string>
}

interface ConversationItemProps {
  conversation: Conversation
  isSelected: boolean
  onClick: () => void
  userName?: string
}

export const ConversationItem = ({ conversation, isSelected, onClick, userName }: ConversationItemProps) => {
  const isOpen = ['pending', 'assigned'].includes(conversation.status)

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  return (
    <div
      onClick={onClick}
      className={`p-4 border-b border-gray-700 cursor-pointer transition-colors
        ${isSelected ? 'bg-gray-700' : 'hover:bg-gray-700/50'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center flex-shrink-0">
            <User size={16} className="text-gray-300" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-white font-medium truncate">
              {userName || conversation.tags?.userName || conversation.requester?.name || 'User'}
            </div>
            <div className="text-gray-400 text-sm flex items-center gap-2">
              {isOpen ? (
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {conversation.assignee ? 'Assigned' : 'Pending'}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-green-400">
                  <CheckCircle2 size={12} />
                  Resolved
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-gray-500 text-xs flex-shrink-0">{formatTime(conversation.updatedAt)}</div>
      </div>
    </div>
  )
}
