"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, LayoutGrid, MessageSquare, Paperclip, Plus, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, memo, useState } from "react"
import { FormattedMessage } from "@/components/formatted-message"
import { PersonaSelection } from "@/components/persona-selection"
import { PersonaSelectionSkeletonPremium } from "@/components/persona-selection-skeleton-premium"
import { UrlInputCard } from "@/components/url-input-card"
import { StudyHeader } from "@/components/study-header"
import { useChat } from "@/lib/hooks/use-chat"
import { useHydratedStore } from "@/lib/hooks/use-hydrated-store"
import { useChatStore } from "@/lib/stores/chat-store"

interface ChatMessageProps {
  message: {
    id?: string
    text: string
    isUser: boolean
    isLoading?: boolean
    timestamp?: number
    suggestedQuestions?: string[]
  }
  onSuggestionClick: (question: string) => void
}

// Memoized chat message component
const ChatMessage = memo(function ChatMessage({ message, onSuggestionClick }: ChatMessageProps) {
  if (message.isUser) {
    return (
      <Card className="h-auto max-w-[600px] rounded-xl border-0 bg-[#141413] p-4 dark:bg-muted">
        <CardContent className="!p-0">
          {message.text.startsWith('data:image/') ? (
            <div className="space-y-2">
              <p className="text-sm text-[#9b9991] dark:text-muted-foreground">Screenshot uploaded for analysis</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={message.text} 
                alt="Uploaded screenshot" 
                className="rounded-lg border border-[#4e4e49] max-h-[300px] object-contain"
              />
            </div>
          ) : (
            <p className="text-base font-normal leading-5 tracking-[0.16px] text-[#f7f7ed] dark:text-foreground">
              {message.text}
            </p>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex items-start gap-2 max-w-[737px]">
      {message.isLoading ? (
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#9b9991]" style={{ animationDelay: '0ms' }}></span>
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#9b9991]" style={{ animationDelay: '150ms' }}></span>
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#9b9991]" style={{ animationDelay: '300ms' }}></span>
          </div>
          <span className="text-sm text-[#9b9991] animate-pulse">{message.text || "Articos is thinking..."}</span>
        </div>
      ) : (
        <>
          <FormattedMessage content={message.text} />
          {message.suggestedQuestions && message.suggestedQuestions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {message.suggestedQuestions.map((question: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => onSuggestionClick(question)}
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
  )
})

export default function ChatPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [isScrolling, setIsScrolling] = useState(false)
  
  // Ensure store is hydrated
  useHydratedStore()
  
  const {
    messages,
    inputText,
    isLoading,
    error,
    showPersonaSelection,
    showUrlInput,
    personas,
    isLoadingPersonas,
    uploadedFile,
    uploadProgress,
    conversationState,
    fileInputRef,
    studyTitle,
    isGeneratingTitle,
    isNewStudy,
    setInputText,
    togglePersonaSelection,
    togglePersonaAttribute,
    handleFileUpload,
    handlePaste,
    handlePersonasContinue,
    handleSuggestionClick,
    handleUrlSubmit,
    initializeChat,
    sendMessage,
    setCustomTitle,
    setIsGeneratingTitle,
    setIsNewStudy,
  } = useChat()
  
  // Access store directly for session checks
  const store = useChatStore()
  
  // Set mounted state and track hydration
  useEffect(() => {
    setMounted(true)
    // Check if store is hydrated
    if (store) {
      setHydrated(true)
    }
  }, [store])
  
  // Initialize chat with URL message - ensure fresh sessions
  useEffect(() => {
    if (mounted && hydrated) {
      const initialMessage = searchParams.get("message")
      if (initialMessage) {
        // Always create a fresh session when visiting with a new URL message
        // This ensures clean state for each landing page test
        initializeChat(initialMessage)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, hydrated, searchParams]) // Run when mounted, hydrated, or URL params change
  
  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Handle scroll events for scrollbar fade effect
  useEffect(() => {
    const scrollContainer = scrollContainerRef.current
    if (!scrollContainer) return

    let scrollTimer: NodeJS.Timeout

    const handleScroll = () => {
      setIsScrolling(true)
      
      // Clear existing timer
      clearTimeout(scrollTimer)
      
      // Set timer to hide scrollbar after scroll ends
      scrollTimer = setTimeout(() => {
        setIsScrolling(false)
      }, 1500)
    }

    scrollContainer.addEventListener('scroll', handleScroll, { passive: true })
    
    return () => {
      scrollContainer.removeEventListener('scroll', handleScroll)
      clearTimeout(scrollTimer)
    }
  }, [mounted])
  
  // Derive placeholder text
  const initialMessage = searchParams.get("message")
  const placeholderText = initialMessage === "Test a Landing Page" && messages.length <= 2 
    ? "Enter URL or paste image link (e.g., articos.com, imgur.com/abc.png)..." 
    : "Ask about research methods, interview questions, or analysis..."
  
  const handleSend = () => {
    sendMessage(inputText)
  }
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      handleSend()
    }
  }

  return (
    <div className="relative flex min-h-screen w-full bg-[#262624] dark:bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 flex h-screen w-[49px] flex-col items-center gap-2.5 border-r-[0.7px] border-[#40403d] bg-[#252522] px-1.5 py-4 dark:border-border dark:bg-card z-20">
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

      {/* Main Content Area - Full width scroll container */}
      <div className={`flex-1 ml-[49px] bg-[#262624] h-screen overflow-y-auto custom-scrollbar ${isScrolling ? 'scrolling' : 'scroll-idle'}`} ref={scrollContainerRef}>
        {/* Study Header - Fixed at top */}
        <header className="sticky top-0 z-10">
          <StudyHeader 
            title={studyTitle}
            isGeneratingTitle={isGeneratingTitle}
            isNewStudy={isNewStudy}
            onTitleChange={(newTitle) => {
              setCustomTitle(newTitle)
            }}
            onStar={() => console.log('Star clicked')}
            onRename={() => console.log('Rename clicked')}
            onDelete={() => console.log('Delete clicked')}
            onShare={() => console.log('Share clicked')}
          />
        </header>

        {/* Chat Messages - Scrollable content */}
        <main className="flex flex-col items-center bg-[#262624] min-h-full">
          <div className="w-full max-w-[1200px] px-8 py-4 space-y-4 flex-1 pb-32">
            {mounted && messages.map((message, index) => (
              <div
                key={message.id || `msg-${index}`}
                className={message.isUser ? "flex justify-end" : "flex justify-start"}
              >
                <ChatMessage message={message} onSuggestionClick={handleSuggestionClick} />
              </div>
            ))}
            
            {/* Error message display */}
            {error && (
              <div className="flex justify-center">
                <Card className="border-destructive/50 bg-destructive/10 max-w-[600px]">
                  <CardContent className="p-4">
                    <p className="text-sm text-destructive">{error}</p>
                  </CardContent>
                </Card>
              </div>
            )}
            
            {/* URL Input UI */}
            {showUrlInput && (
              <div className="w-full max-w-[800px] mx-auto">
                <UrlInputCard 
                  onSubmit={handleUrlSubmit}
                  isLoading={isLoading}
                />
              </div>
            )}
            
            {/* Persona Selection UI */}
            {showPersonaSelection && (
              <div className="w-full">
                {isLoadingPersonas ? (
                  <PersonaSelectionSkeletonPremium />
                ) : (
                  <PersonaSelection
                    personas={personas}
                    onContinue={handlePersonasContinue}
                    onPersonaToggle={togglePersonaSelection}
                    onAttributeToggle={togglePersonaAttribute}
                    websiteUrl={conversationState?.context?.websiteUrl || conversationState?.context?.researchSubject}
                    websiteDescription={conversationState?.context?.websiteDescription || 
                      (conversationState?.context?.researchType === 'landing-page-screenshot' 
                        ? 'Analyzing your landing page screenshot to identify target audience and optimization opportunities.'
                        : undefined)}
                    screenshotUrl={conversationState?.context?.screenshotUrl}
                  />
                )}
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area - Fixed at bottom */}
          {!showUrlInput && (
            <footer className="sticky bottom-0 w-full pt-4 pb-6">
              <div className="w-full max-w-[753px] mx-auto px-8">
                <div className="flex flex-col items-center gap-1">
                  <Card className="chat-input-card w-full rounded-[18px] border-[0.7px] border-[#40403d] bg-[#30302e] p-0 dark:border-border dark:bg-card">
                    <CardContent className="!p-0 flex h-[101px] flex-col items-center justify-center gap-2.5">
                      <div className="relative flex w-full flex-col items-start gap-[19px] px-[15px] py-3.5">
                        <input
                          type="text"
                          placeholder={placeholderText}
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={handleKeyDown}
                          onPaste={handlePaste}
                          disabled={isLoading}
                          className="mt-[-1.00px] w-full bg-transparent text-base font-normal leading-5 tracking-[0.16px] text-[#9b9991] placeholder:text-[#9b9991] focus:outline-none dark:text-muted-foreground dark:placeholder:text-muted-foreground"
                        />

                        <div className="relative flex w-full items-center justify-between">
                          <div className="flex items-center gap-2">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleFileUpload}
                              className="hidden"
                              disabled={isLoading}
                            />
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-[9px] border-[0.5px] border-[#4a4a46] bg-transparent hover:bg-[#3a3a38] hover:border-[#6e6e69] transition-colors dark:border-border dark:hover:bg-muted"
                              onClick={() => fileInputRef.current?.click()}
                              disabled={isLoading}
                            >
                              {uploadedFile ? (
                                <div className="relative w-full h-full flex items-center justify-center">
                                  <div className="absolute inset-0 rounded-[9px] bg-primary/10" />
                                  <div 
                                    className="absolute inset-0 rounded-[9px] bg-primary/20 origin-left transition-transform"
                                    style={{ transform: `scaleX(${uploadProgress / 100})` }}
                                  />
                                  <Loader2 className="h-[18px] w-[18px] animate-spin text-primary relative z-10" />
                                </div>
                              ) : (
                                <Paperclip className="h-[18px] w-[18px] text-white dark:text-foreground" />
                              )}
                            </Button>
                            {uploadedFile && (
                              <span className="text-xs text-muted-foreground animate-in fade-in duration-300">
                                {uploadProgress < 100 ? `${uploadProgress}%` : 'Processing...'}
                              </span>
                            )}
                          </div>

                          <Button
                            size="icon"
                            className="h-8 w-8 rounded-[7px] bg-primary p-1.5 hover:bg-primary/90 disabled:opacity-50"
                            onClick={handleSend}
                            disabled={isLoading || (!inputText.trim() && !uploadedFile)}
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
              </div>
            </footer>
          )}
        </main>
      </div>
    </div>
  )
}