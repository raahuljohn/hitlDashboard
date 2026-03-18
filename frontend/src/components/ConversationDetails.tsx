import { useState } from 'react'
import { User, Calendar, Tag, Hash, ChevronDown, ChevronRight } from 'lucide-react'

interface Conversation {
  id: string
  status: string
  title?: string
  description?: string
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

interface ConversationDetailsProps {
  conversation: Conversation
}

export const ConversationDetails = ({ conversation }: ConversationDetailsProps) => {
  const [showSystemTags, setShowSystemTags] = useState(false)

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString()
  }

  // Separate regular tags from hitl: prefixed system tags
  const allTags = conversation.tags || {}
  const regularTags = Object.entries(allTags).filter(([key]) => !key.startsWith('hitl:') && !key.startsWith('hitl#'))
  const systemTags = Object.entries(allTags).filter(([key]) => key.startsWith('hitl:') || key.startsWith('hitl#'))

  return (
    <div className="p-4 space-y-4">
      <h3 className="text-white font-semibold border-b border-gray-700 pb-2">Details</h3>

      {/* Requester */}
      <div className="space-y-1">
        <div className="text-gray-400 text-xs uppercase tracking-wide flex items-center gap-1">
          <User size={12} />
          Requester
        </div>
        <div className="text-white">{conversation.tags?.userName || conversation.requester?.name || 'User'}</div>
        {conversation.tags?.userEmail && (
          <div className="text-gray-400 text-sm">{conversation.tags.userEmail}</div>
        )}
        {conversation.requester?.id && (
          <div className="text-gray-500 text-xs font-mono">{conversation.requester.id}</div>
        )}
      </div>

      {/* Description */}
      {conversation.description && (
        <div className="space-y-1">
          <div className="text-gray-400 text-xs uppercase tracking-wide">Description</div>
          <div className="text-white text-sm whitespace-pre-wrap">{conversation.description}</div>
        </div>
      )}

      {/* Status */}
      <div className="space-y-1">
        <div className="text-gray-400 text-xs uppercase tracking-wide flex items-center gap-1">
          <Tag size={12} />
          Status
        </div>
        <div className="text-white capitalize">{conversation.status}</div>
      </div>

      {/* Conversation ID */}
      <div className="space-y-1">
        <div className="text-gray-400 text-xs uppercase tracking-wide flex items-center gap-1">
          <Hash size={12} />
          Conversation ID
        </div>
        <div className="text-gray-300 text-xs font-mono break-all">{conversation.id}</div>
      </div>

      {/* Created */}
      <div className="space-y-1">
        <div className="text-gray-400 text-xs uppercase tracking-wide flex items-center gap-1">
          <Calendar size={12} />
          Created
        </div>
        <div className="text-white text-sm">{formatDate(conversation.createdAt)}</div>
      </div>

      {/* Updated */}
      <div className="space-y-1">
        <div className="text-gray-400 text-xs uppercase tracking-wide flex items-center gap-1">
          <Calendar size={12} />
          Last Updated
        </div>
        <div className="text-white text-sm">{formatDate(conversation.updatedAt)}</div>
      </div>

      {/* Regular Tags */}
      {regularTags.length > 0 && (
        <div className="space-y-2">
          <div className="text-gray-400 text-xs uppercase tracking-wide">Tags</div>
          <div className="space-y-1">
            {regularTags.map(([key, value]) => (
              <div key={key} className="text-xs">
                <span className="text-gray-400">{key}:</span>{' '}
                <span className="text-gray-300">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Tags (collapsible) */}
      {systemTags.length > 0 && (
        <div className="space-y-2">
          <button
            onClick={() => setShowSystemTags(!showSystemTags)}
            className="text-gray-500 text-xs uppercase tracking-wide flex items-center gap-1 hover:text-gray-400 transition-colors"
          >
            {showSystemTags ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            System Tags ({systemTags.length})
          </button>
          {showSystemTags && (
            <div className="space-y-1 pl-4 border-l border-gray-700">
              {systemTags.map(([key, value]) => (
                <div key={key} className="text-xs">
                  <span className="text-gray-500">{key}:</span>{' '}
                  <span className="text-gray-400">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
