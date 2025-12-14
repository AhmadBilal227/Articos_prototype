"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, LayoutGrid, MessageSquare, Paperclip, Plus, Loader2 } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, useRef } from "react"
import { getUseCaseFromMessage } from "@/lib/chat-utils"
import { FormattedMessage } from "@/components/formatted-message"
import { PersonaSelection } from "@/components/persona-selection"

interface Message {
  text: string
  isUser: boolean
  isLoading?: boolean
  suggestedQuestions?: string[]
  personas?: Array<{
    role: string
    relevance?: string
    preSelected?: boolean
  }>
}

export default function ChatPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [messages, setMessages] = useState<Message[]>([])
  const [inputText, setInputText] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [useCase, setUseCase] = useState<string>('')
  const [conversationState, setConversationState] = useState<any>(null)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const [showPersonaSelection, setShowPersonaSelection] = useState(false)
  const [personas, setPersonas] = useState<any[]>([])
  const initialMessage = searchParams.get("message")

  const sendMessage = async (text: string, isInitial = false) => {
    if (!text.trim() || isLoading) return

    const userMessage = { text, isUser: true }
    const currentMessages = isInitial ? [userMessage] : [...messages, userMessage]
    
    if (!isInitial) {
      setMessages(currentMessages)
      setInputText("")
    }
    
    // Add loading message
    setMessages([...currentMessages, { text: "", isUser: false, isLoading: true }])
    setIsLoading(true)
    setError(null)

    try {
      // Use agentic API
      const response = await fetch('/api/chat/agentic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          sessionId,
          state: conversationState
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      // Update conversation state
      if (data.state) {
        setConversationState(data.state)
      }

      // Check if we need to show persona selection
      if (data.response === 'persona_selection' && data.personas) {
        setShowPersonaSelection(true)
        setPersonas(data.personas)
        // Remove the loading message
        setMessages(prev => prev.filter(m => !m.isLoading))
      } else {
        // Update the message with the response
        setMessages(prev => {
          const newMessages = [...prev]
          const lastIndex = newMessages.length - 1
          if (lastIndex >= 0) {
            newMessages[lastIndex] = {
              text: data.response,
              isUser: false,
              isLoading: false,
              suggestedQuestions: data.suggestedQuestions
            }
          }
          return newMessages
        })
      }
    } catch (error) {
      console.error('Chat error:', error)
      setError(error instanceof Error ? error.message : 'An error occurred')
      
      // Remove loading message and add error message
      setMessages(prev => {
        const newMessages = prev.filter(m => !m.isLoading)
        return [...newMessages, {
          text: "I'm sorry, I encountered an error. Please try again later.",
          isUser: false
        }]
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSend = () => {
    sendMessage(inputText)
  }

  const handlePersonasContinue = (selectedPersonas: string[]) => {
    // Add a message showing selected personas
    const personaMessage = `Great! I'll research for these personas: ${selectedPersonas.join(', ')}`
    setMessages(prev => [...prev, { text: personaMessage, isUser: false }])
    setShowPersonaSelection(false)
    
    // Update conversation state to move to research phase
    setConversationState(prev => ({
      ...prev,
      phase: 'research_ready',
      selectedPersonas
    }))
    
    // Start deep research
    setTimeout(() => {
      sendMessage('Start deep research with selected personas', false)
    }, 500)
  }

  // Initialize chat with URL message
  useEffect(() => {
    if (initialMessage && messages.length === 0) {
      const detectedUseCase = getUseCaseFromMessage(initialMessage)
      setUseCase(detectedUseCase)
      
      // Set initial context based on use case
      let initialContext = {}
      if (initialMessage.includes('Discovery Research')) {
        initialContext = { 
          researchType: 'discovery',
          researchGoals: ['Understand user needs and pain points']
        }
      } else if (initialMessage.includes('Problem Validation')) {
        initialContext = { 
          researchType: 'problem-validation',
          researchGoals: ['Validate if the problem is worth solving']
        }
      } else if (initialMessage.includes('Solution Validation')) {
        initialContext = { 
          researchType: 'solution-validation',
          researchGoals: ['Test solution with target users']
        }
      }
      
      setConversationState({
        phase: 'context_gathering',
        context: initialContext,
        conversationHistory: [],
        lastUserInput: '',
        clarificationAttempts: 0
      })
      
      // Add initial message
      const initMsg = { text: `I want to do ${initialMessage}`, isUser: true }
      setMessages([initMsg])
      
      // Small delay to ensure state is set
      const timer = setTimeout(() => {
        sendMessage(`I want to do ${initialMessage}`, true)
      }, 100)

      return () => clearTimeout(timer)
    }
  }, []) // Run only once on mount

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="relative flex min-h-screen w-full bg-[#262624] dark:bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 flex h-screen w-[49px] flex-col items-center gap-2.5 border-r-[0.7px] border-[#40403d] bg-[#252522] px-1.5 py-4 dark:border-border dark:bg-card">
        <nav className="flex w-full flex-col items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-[22px] w-[22px] p-0 hover:bg-transparent"
            onClick={() => router.push("/articos")}
          >
            <LayoutGrid className="h-[22px] w-[22px] text-white dark:text-foreground" />
          </Button>

          <div className="flex w-full flex-col items-center gap-4">
            <Button
              size="icon"
              className="h-[22px] w-[22px] rounded-full bg-primary p-0.5 hover:bg-primary/90"
            >
              <Plus className="h-[18px] w-[18px] text-primary-foreground" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-[18px] w-[18px] p-0 hover:bg-transparent"
            >
              <MessageSquare className="h-[18px] w-[18px] text-white dark:text-foreground" />
            </Button>
          </div>
        </nav>

        <div className="mt-auto">
          <Avatar className="h-9 w-9 rounded-[18px] bg-[#c2bfb6] dark:bg-muted">
            <AvatarFallback className="bg-[#c2bfb6] text-base font-semibold text-[#262624] dark:bg-muted dark:text-muted-foreground">
              SG
            </AvatarFallback>
          </Avatar>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-[49px] flex flex-1 flex-col items-center">
        {/* Chat Messages */}
        <div className="flex-1 w-full max-w-[1200px] px-8 py-4 space-y-4 overflow-y-auto">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.isUser ? "justify-end" : "justify-start"}`}
            >
              {message.isUser ? (
                <Card className="h-auto max-w-[600px] rounded-xl border-0 bg-[#141413] p-4 dark:bg-muted">
                  <CardContent className="!p-0">
                    <p className="text-base font-normal leading-5 tracking-[0.16px] text-[#f7f7ed] dark:text-foreground">
                      {message.text}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="flex items-start gap-2 max-w-[737px]">
                  {message.isLoading && message.text === "" ? (
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#9b9991]" style={{ animationDelay: '0ms' }}></span>
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#9b9991]" style={{ animationDelay: '150ms' }}></span>
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#9b9991]" style={{ animationDelay: '300ms' }}></span>
                      </div>
                      <span className="text-sm text-[#9b9991] animate-pulse">Articos is thinking...</span>
                    </div>
                  ) : (
                    <>
                      <FormattedMessage content={message.text} />
                      {message.suggestedQuestions && message.suggestedQuestions.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {message.suggestedQuestions.map((question, idx) => (
                            <button
                              key={idx}
                              onClick={() => sendMessage(question)}
                              className="rounded-lg border border-[#4e4e49] bg-[#30302e] px-3 py-1.5 text-sm text-[#f7f7ed] transition-colors hover:bg-[#3a3a38] hover:border-[#6e6e69]"
                            >
                              {question}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
          
          {/* Persona Selection UI */}
          {showPersonaSelection && (
            <div className="w-full max-w-[737px]">
              <PersonaSelection
                personas={personas}
                onContinue={handlePersonasContinue}
                websiteUrl={conversationState?.context?.websiteUrl || conversationState?.context?.researchSubject}
                websiteDescription={conversationState?.context?.websiteDescription}
                screenshotUrl={conversationState?.context?.screenshotUrl}
              />
            </div>
          )}
        </div>

        {/* Input Area */}
        <footer className="w-full max-w-[753px]">
          <div className="flex flex-col items-center gap-1">
            <Card className="w-full rounded-[18px] border-[0.7px] border-[#40403d] bg-[#30302e] p-0 dark:border-border dark:bg-card">
              <CardContent className="!p-0 flex h-[101px] flex-col items-center justify-center gap-2.5">
                <div className="relative flex w-full flex-col items-start gap-[19px] px-[15px] py-3.5">
                  <input
                    type="text"
                    placeholder="Ask about research methods, interview questions, or analysis..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSend()}
                    disabled={isLoading}
                    className="mt-[-1.00px] w-full bg-transparent text-base font-normal leading-5 tracking-[0.16px] text-[#9b9991] placeholder:text-[#9b9991] focus:outline-none dark:text-muted-foreground dark:placeholder:text-muted-foreground"
                  />

                  <div className="relative flex w-full items-center justify-between">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-[9px] border-[0.5px] border-[#4a4a46] bg-transparent hover:bg-transparent dark:border-border"
                    >
                      <Paperclip className="h-[18px] w-[18px] text-white dark:text-foreground" />
                    </Button>

                    <Button
                      size="icon"
                      className="h-8 w-8 rounded-[7px] bg-primary p-1.5 hover:bg-primary/90 disabled:opacity-50"
                      onClick={handleSend}
                      disabled={isLoading || !inputText.trim()}
                    >
                      {isLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin text-primary-foreground" />
                      ) : (
                        <ArrowRight className="h-5 w-5 text-primary-foreground" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <p className="relative flex items-center justify-center text-center text-[13px] font-normal leading-5 tracking-[0.13px] text-[#9b9991] dark:text-muted-foreground">
              Articos AI can make mistakes. Please double check results.
            </p>
          </div>
        </footer>
      </main>
    </div>
  )
}