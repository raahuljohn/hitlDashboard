import { useEffect, useState, useRef, useCallback } from 'react'
import { useHITLClientStore } from '@/stores/hitlClientStore'
import { nanoid } from 'nanoid'
import { Send, Loader2 } from 'lucide-react'

interface Message {
  id: string
  payload?: {
    type: string
    text?: string
  }
  userId?: string
  createdAt: string
  metadata?: {
    clientMessageId?: string
  }
  source?: {
    type: 'user' | 'bot'
    userId?: string
  }
  // For optimistic updates
  isFromAgent?: boolean
}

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

interface HITLChatProps {
  conversation: Conversation
  isAssignedToMe: boolean
}

export const HITLChat = ({ conversation, isAssignedToMe }: HITLChatProps) => {
  const client = useHITLClientStore((s) => s.client)
  const hitlUserId = useHITLClientStore((s) => s.hitlUserId)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Load messages
  const loadMessages = useCallback(async () => {
    if (!client) return

    setIsLoading(true)
    try {
      // Get pre-escalation history
      const { hitlMessageHistory } = await client.getConversationHistory({
        conversationId: conversation.id,
      })

      // Get current messages
      const { messages: currentMessages } = await client.listConversationMessages({
        conversationId: conversation.id,
      })

      // Combine: history first, then current messages (reversed to be chronological)
      const allMessages = [
        ...(hitlMessageHistory as unknown as Message[]),
        ...(currentMessages.reverse() as unknown as Message[]),
      ]
      setMessages(allMessages)
    } catch (error) {
      console.error('Failed to load messages:', error)
    } finally {
      setIsLoading(false)
    }
  }, [client, conversation.id])

  useEffect(() => {
    loadMessages()
  }, [loadMessages])

  // Real-time subscription
  useEffect(() => {
    if (!client) return

    const on = client.listenConversation({ conversationId: conversation.id })

    const unsubscribe = on('message_created', (msg: Message) => {
      setMessages((prev) => {
        // Handle optimistic update replacement
        const clientMessageId = msg.metadata?.clientMessageId
        if (clientMessageId) {
          const existingIdx = prev.findIndex((m) => m.id === clientMessageId || m.metadata?.clientMessageId === clientMessageId)
          if (existingIdx !== -1) {
            return [...prev.slice(0, existingIdx), msg, ...prev.slice(existingIdx + 1)]
          }
        }
        return [...prev, msg]
      })
    })

    return () => {
      unsubscribe()
    }
  }, [client, conversation.id])

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || !isAssignedToMe || !client || isSending) return

    const text = input.trim()
    const clientMessageId = nanoid()

    // Optimistic update
    const optimisticMessage: Message = {
      id: clientMessageId,
      payload: { type: 'text', text },
      userId: conversation.assignee?.id,
      createdAt: new Date().toISOString(),
      metadata: { clientMessageId },
      source: { type: 'bot' }, // Agent messages are 'bot' type
      isFromAgent: true,
    }

    setMessages((prev) => [...prev, optimisticMessage])
    setInput('')
    setIsSending(true)

    try {
      await client.createMessage({
        conversationId: conversation.id,
        payload: { type: 'text', text },
        metadata: { clientMessageId },
      })
    } catch (error) {
      console.error('Failed to send message:', error)
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== clientMessageId))
      setInput(text) // Restore input
    } finally {
      setIsSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const formatTime = (dateStr: string | undefined) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return ''
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-400">No messages yet</div>
        ) : (
          messages.map((msg, index) => {
            // Agent's messages go on the right:
            // - Optimistic messages (isFromAgent flag)
            // - Bot messages (source.type === 'bot')
            // - Messages from current user (userId matches hitlUserId)
            // - Messages from source.userId matching hitlUserId
            const isFromAgent =
              msg.isFromAgent ||
              msg.source?.type === 'bot' ||
              (msg.userId && msg.userId === hitlUserId) ||
              (msg.source?.userId && msg.source.userId === hitlUserId)
            return (
              <div key={msg.id || msg.metadata?.clientMessageId || `msg-${index}`} className={`flex ${isFromAgent ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[70%] p-3 rounded-lg ${
                    isFromAgent ? 'bg-blue-600 text-white' : 'bg-gray-700 text-white'
                  }`}
                >
                  {msg.payload?.text && <div className="whitespace-pre-wrap break-words">{msg.payload.text}</div>}
                  {msg.payload?.type && msg.payload.type !== 'text' && !msg.payload.text && (
                    <div className="text-gray-300 italic">[{msg.payload.type}]</div>
                  )}
                  <div className={`text-xs mt-1 ${isFromAgent ? 'text-blue-200' : 'text-gray-400'}`}>
                    {formatTime(msg.createdAt)}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Composer */}
      <div className="p-4 border-t border-gray-700 bg-gray-800">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isAssignedToMe ? 'Type a message...' : 'Assign conversation to respond'}
            disabled={!isAssignedToMe || isSending}
            className="flex-1 bg-gray-700 text-white p-3 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={sendMessage}
            disabled={!isAssignedToMe || !input.trim() || isSending}
            className="bg-blue-600 text-white px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  )
}
