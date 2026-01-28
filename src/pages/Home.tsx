import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { MessageCircle, X, Minus, Send, User, Bot, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent configuration
const AGENT_ID = '697a23f7770c35d0c7588a11'
const MAX_CHARS = 500

// TypeScript interfaces based on ACTUAL test response
interface ConfidenceLevel {
  level: 'high' | 'medium' | 'low'
  color: string
  bgColor: string
}

interface SupportAgentResult {
  answer: string
  confidence: string
  sources: string[]
  suggest_human_support: boolean
  human_support_reason: string
  related_topics: string[]
}

interface SupportAgentResponse extends NormalizedAgentResponse {
  result: SupportAgentResult
}

interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  response?: SupportAgentResult
}

// Chat bubble component
function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex gap-2 mb-4', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
          <Bot className="w-5 h-5 text-white" />
        </div>
      )}

      <div className={cn('flex flex-col max-w-[80%]', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-2 break-words',
            isUser
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-gray-100 text-gray-900 rounded-bl-sm'
          )}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Agent response details */}
        {!isUser && message.response && (
          <div className="mt-2 space-y-2 w-full">
            {/* Confidence indicator */}
            {message.response.confidence && (
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    'text-xs',
                    message.response.confidence === 'high' && 'border-green-500 text-green-700',
                    message.response.confidence === 'medium' && 'border-yellow-500 text-yellow-700',
                    message.response.confidence === 'low' && 'border-red-500 text-red-700'
                  )}
                >
                  {message.response.confidence} confidence
                </Badge>
              </div>
            )}

            {/* Sources */}
            {message.response.sources && message.response.sources.length > 0 && (
              <div className="text-xs text-gray-500">
                <span className="font-medium">Sources:</span>{' '}
                {message.response.sources.join(', ')}
              </div>
            )}

            {/* Related topics */}
            {message.response.related_topics && message.response.related_topics.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {message.response.related_topics.map((topic, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {topic}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        <span className="text-xs text-gray-400 mt-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center">
          <User className="w-5 h-5 text-gray-600" />
        </div>
      )}
    </div>
  )
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex gap-2 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
        <Bot className="w-5 h-5 text-white" />
      </div>
      <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}

// Contact support button
function ContactSupportButton({ reason }: { reason?: string }) {
  const handleContact = () => {
    // In a real app, this would open a contact form or email
    alert(reason || 'Contact support for further assistance')
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
      <p className="text-sm text-gray-700 mb-2">
        {reason || 'Need more help? Contact our human support team.'}
      </p>
      <Button
        onClick={handleContact}
        variant="outline"
        size="sm"
        className="w-full border-blue-500 text-blue-600 hover:bg-blue-50"
      >
        Contact Human Support
      </Button>
    </div>
  )
}

// Main Home component
export default function Home() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showPulse, setShowPulse] = useState(true)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping])

  // Initialize with welcome message when opened for first time
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: ChatMessage = {
        id: 'welcome',
        role: 'agent',
        content: 'Hi! How can I help you today?',
        timestamp: new Date(),
      }
      setMessages([welcomeMessage])
      setShowPulse(false)
    }
  }, [isOpen, messages.length])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isTyping) return

    // Create user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date(),
    }

    // Add user message and clear input
    setMessages(prev => [...prev, userMessage])
    const currentInput = inputValue.trim()
    setInputValue('')
    setIsTyping(true)

    try {
      // Call AI agent
      const result = await callAIAgent(currentInput, AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const agentResponse = result.response as SupportAgentResponse

        // Create agent message
        const agentMessage: ChatMessage = {
          id: `agent-${Date.now()}`,
          role: 'agent',
          content: agentResponse.result.answer,
          timestamp: new Date(),
          response: agentResponse.result,
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        // Error handling
        const errorMessage: ChatMessage = {
          id: `error-${Date.now()}`,
          role: 'agent',
          content: result.response.message || 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'agent',
        content: 'Sorry, something went wrong. Please try again.',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsTyping(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    if (value.length <= MAX_CHARS) {
      setInputValue(value)
    }
  }

  // Check if we should show contact support button
  const showContactSupport = messages.some(
    msg => msg.role === 'agent' && msg.response?.suggest_human_support
  )
  const supportReason = messages.find(
    msg => msg.role === 'agent' && msg.response?.suggest_human_support
  )?.response?.human_support_reason

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main content area */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Customer Support Demo
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Click the chat widget in the bottom-right corner to get started
          </p>
          <div className="bg-white rounded-lg shadow-sm p-8 text-left">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              About This Support Agent
            </h2>
            <p className="text-gray-600 mb-4">
              This AI-powered support agent can help you with:
            </p>
            <ul className="space-y-2 text-gray-600">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>Account and password issues</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>General troubleshooting and guidance</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>Product information and documentation</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>Escalation to human support when needed</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Chat Widget - Collapsed State */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={() => setIsOpen(true)}
            className={cn(
              'w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg transition-all flex items-center justify-center',
              showPulse && 'animate-pulse'
            )}
            aria-label="Open chat"
          >
            <MessageCircle className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Chat Widget - Expanded State */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[400px] h-[600px] flex flex-col">
          <Card className="flex flex-col h-full shadow-2xl">
            {/* Header */}
            <CardHeader className="bg-blue-600 text-white rounded-t-lg flex-shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                    <Bot className="w-6 h-6" />
                  </div>
                  <div>
                    <CardTitle className="text-white text-base font-semibold">
                      Support Agent
                    </CardTitle>
                    <div className="flex items-center gap-1 mt-1">
                      <div className="w-2 h-2 rounded-full bg-green-400" />
                      <span className="text-xs text-white/90">Online</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 hover:bg-white/10 rounded transition-colors"
                    aria-label="Minimize chat"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 hover:bg-white/10 rounded transition-colors"
                    aria-label="Close chat"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </CardHeader>

            {/* Messages Area */}
            <CardContent className="flex-1 overflow-hidden p-0">
              <ScrollArea className="h-full px-4 py-4">
                {messages.map(message => (
                  <ChatBubble key={message.id} message={message} />
                ))}

                {isTyping && <TypingIndicator />}

                {/* Contact Support CTA */}
                {showContactSupport && !isTyping && (
                  <ContactSupportButton reason={supportReason} />
                )}

                <div ref={messagesEndRef} />
              </ScrollArea>
            </CardContent>

            <Separator />

            {/* Input Area */}
            <div className="p-4 flex-shrink-0 bg-gray-50 rounded-b-lg">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Input
                    value={inputValue}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    disabled={isTyping}
                    className="resize-none bg-white"
                  />
                  <div className="text-xs text-gray-400 mt-1 text-right">
                    {inputValue.length}/{MAX_CHARS}
                  </div>
                </div>
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isTyping}
                  className="bg-blue-600 hover:bg-blue-700"
                  size="icon"
                >
                  {isTyping ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <div className="text-center mt-2">
                <button
                  onClick={() => {
                    if (confirm('Contact human support?')) {
                      alert('Human support feature would be integrated here')
                    }
                  }}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Contact Human Support
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
