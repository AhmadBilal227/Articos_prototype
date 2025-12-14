import { useCallback, useRef } from 'react'
import { useChatStore } from '@/lib/stores/chat-store'
import { getUseCaseFromMessage } from '@/lib/chat-utils'

export function useChat() {
  const store = useChatStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const {
    currentSessionId,
    inputText,
    isLoading,
    error,
    showPersonaSelection,
    showUrlInput,
    personas,
    isLoadingPersonas,
    uploadedFile,
    uploadProgress,
    setInputText,
    setIsLoading,
    setError,
    setShowPersonaSelection,
    setShowUrlInput,
    setPersonas,
    addPersonas,
    updatePersona,
    togglePersonaSelection,
    togglePersonaAttribute,
    setIsLoadingPersonas,
    setUploadedFile,
    setUploadProgress,
    addMessage,
    updateLastMessage,
    setConversationState,
    clearError,
    getCurrentSession,
    getCurrentMessages,
    createFreshSession,
    setStudyTitle,
    setCustomTitle,
    setIsGeneratingTitle,
    setIsNewStudy,
  } = store
  
  const messages = getCurrentMessages()
  const session = getCurrentSession()
  const conversationState = session?.conversationState || null
  
  const sendMessage = useCallback(async (text: string, isInitial = false) => {
    if (!text.trim() || isLoading) return
    
    // If this is an initial message, initializeChat will handle the API call
    if (isInitial) return
    
    // Handle persona refinement detection
    if (showPersonaSelection && !isInitial) {
      const lowerText = text.toLowerCase()
      
      const jobTitles = ['developer', 'designer', 'engineer', 'manager', 'analyst', 
                         'consultant', 'founder', 'ceo', 'cto', 'architect', 
                         'researcher', 'scientist', 'marketer', 'executive']
      
      const refinementPhrases = ['what about', 'how about', 'include', 'forgot', 
                                 "don't forget", 'also need', 'should have', 
                                 'missing', 'what if', 'consider']
      
      const isPersonaRefinement = lowerText.includes('persona') || 
                                  lowerText.includes('audience') || 
                                  lowerText.includes('user') ||
                                  lowerText.includes('role') ||
                                  lowerText.includes('add') ||
                                  lowerText.includes('remove') ||
                                  lowerText.includes('change') ||
                                  jobTitles.some(title => lowerText.includes(title)) ||
                                  refinementPhrases.some(phrase => lowerText.includes(phrase))
      
      if (isPersonaRefinement && conversationState) {
        // Keep existing personas but mark as refinement
        setConversationState({
          ...conversationState,
          personaRefinementRequest: text
        })
      } else {
        setShowPersonaSelection(false)
        setPersonas([])
        addMessage({ 
          text: "I understand you'd like to explore something different. Let me help you with that.", 
          isUser: false 
        })
      }
    }
    
    // Similar logic for persona_refinement_possible phase
    if (conversationState?.phase === 'persona_refinement_possible' && !isInitial) {
      const lowerText = text.toLowerCase()
      
      const jobTitles = ['developer', 'designer', 'engineer', 'manager', 'analyst', 
                         'consultant', 'founder', 'ceo', 'cto', 'architect', 
                         'researcher', 'scientist', 'marketer', 'executive']
      
      const refinementPhrases = ['what about', 'how about', 'include', 'forgot', 
                                 "don't forget", 'also need', 'should have', 
                                 'missing', 'what if', 'consider']
      
      const isPersonaRefinement = lowerText.includes('persona') || 
                                  lowerText.includes('audience') || 
                                  lowerText.includes('user') ||
                                  lowerText.includes('role') ||
                                  lowerText.includes('add') ||
                                  lowerText.includes('remove') ||
                                  lowerText.includes('change') ||
                                  jobTitles.some(title => lowerText.includes(title)) ||
                                  refinementPhrases.some(phrase => lowerText.includes(phrase))
      
      if (isPersonaRefinement) {
        setShowPersonaSelection(true)
        setConversationState({
          ...conversationState,
          personaRefinementRequest: text
        })
      } else {
        setShowPersonaSelection(false)
        setConversationState({
          ...conversationState,
          phase: 'research_ready'
        })
      }
    }
    
    // Detect if this is likely to result in persona generation and show skeleton early
    const isUrlSubmission = text.includes('.com') || text.includes('http') || 
                           (conversationState?.phase === 'awaiting_comprehensive_response' && 
                            conversationState?.context?.researchType === 'landing-page-url')
    
    if (isUrlSubmission && !isInitial) {
      // Show persona loading skeleton immediately for URL submissions
      setIsLoadingPersonas(true)
      setShowPersonaSelection(true)
    }
    
    // Add user message
    addMessage({ text, isUser: true })
    
    if (!isInitial) {
      setInputText('')
    }
    
    // Add loading message
    const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']
    const isImageUrl = imageExtensions.some(ext => text.toLowerCase().includes(ext)) ||
                       text.toLowerCase().includes('imgur') ||
                       text.toLowerCase().includes('cloudinary')
    
    const loadingMessage = conversationState?.phase === 'awaiting_comprehensive_response' || 
                          text.toLowerCase().includes('.com') || 
                          text.toLowerCase().includes('http')
      ? isImageUrl 
        ? "Analyzing the screenshot and identifying key stakeholders..."
        : "Analyzing the website and identifying key stakeholders..."
      : ""
    
    addMessage({ text: loadingMessage, isUser: false, isLoading: true })
    setIsLoading(true)
    clearError()
    
    try {
      const response = await fetch('/api/chat/agentic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          sessionId: currentSessionId,
          state: conversationState
        }),
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data = await response.json()
      
      console.log('[use-chat] Response received:', {
        hasResponse: !!data.response,
        responseType: data.response,
        hasPersonas: !!data.personas,
        personaCount: data.personas?.length,
        hasState: !!data.state,
        phase: data.phase
      })
      
      // Update conversation state
      if (data.state) {
        setConversationState(data.state)
      }
      
      // Update study title if provided
      if (data.studyTitle) {
        setStudyTitle(data.studyTitle)
      }
      
      // Handle different response types
      if (data.response === 'persona_selection') {
        console.log('[use-chat] Persona selection response detected')
        
        // Don't set loading state here if it's already set from early detection
        if (!isLoadingPersonas) {
          setIsLoadingPersonas(true)
          setShowPersonaSelection(true)
        }
        
        // Check if personas are present
        if (!data.personas || data.personas.length === 0) {
          console.error('[use-chat] No personas in response!')
          setIsLoadingPersonas(false)
          updateLastMessage({ 
            text: "I couldn't generate personas. Please try again.", 
            isUser: false, 
            isLoading: false 
          })
          return
        }
        
        // Remove loading message immediately before showing personas
        updateLastMessage({ isLoading: false, text: '' })
        
        // Set personas immediately without delay
        console.log('[use-chat] Setting personas:', data.personas.length)
        
        if (conversationState?.personaRefinementRequest) {
          // For refinement, add new personas to existing ones
          addMessage({ 
            text: "I've added new personas based on your feedback. You can now select from all available options:", 
            isUser: false 
          })
          addPersonas(data.personas)
          setConversationState({
            ...conversationState,
            personaRefinementRequest: null
          })
        } else {
          // For initial selection, replace personas
          setPersonas(data.personas)
        }
        
        // Mark loading as complete
        setIsLoadingPersonas(false)
        
        // Scroll to bottom after showing personas with a small delay for rendering
        setTimeout(() => {
          const element = document.querySelector('[data-persona-selection]')
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        }, 100)
        
        // Important: return early to prevent the default message update
        return
      } else if (data.response === 'url_input_required') {
        updateLastMessage({
          text: "I'll help you test your landing page! Please share the URL or upload a screenshot of the page you'd like me to analyze.",
          isUser: false,
          isLoading: false
        })
        setShowUrlInput(true)
      } else {
        // Check if the response is asking for a URL
        const isAskingForUrl = data.response && (
          data.response.toLowerCase().includes('url') && 
          data.response.toLowerCase().includes('landing page') &&
          data.response.includes('?')
        )
        
        if (isAskingForUrl) {
          updateLastMessage({
            text: data.response,
            isUser: false,
            isLoading: false
          })
          setShowUrlInput(true)
        } else {
          updateLastMessage({
            text: data.response,
            isUser: false,
            isLoading: false,
            suggestedQuestions: data.suggestedQuestions
          })
        }
      }
    } catch (err) {
      console.error('Chat error:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
      
      // Hide persona loading if there was an error
      setIsLoadingPersonas(false)
      setShowPersonaSelection(false)
      setPersonas([])
      
      updateLastMessage({
        text: "I'm sorry, I encountered an error. Please try again later.",
        isUser: false,
        isLoading: false
      })
    } finally {
      setIsLoading(false)
    }
  }, [
    isLoading,
    isLoadingPersonas,
    showPersonaSelection,
    conversationState,
    currentSessionId,
    setInputText,
    setIsLoading,
    clearError,
    setError,
    setShowPersonaSelection,
    setPersonas,
    addPersonas,
    setConversationState,
    addMessage,
    updateLastMessage,
    setIsLoadingPersonas,
    setShowUrlInput,
  ])
  
  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      setTimeout(clearError, 5000)
      return
    }
    
    setUploadedFile(file)
    setUploadProgress(0)
    
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 200)
    
    try {
      const reader = new FileReader()
      reader.onloadend = async () => {
        const base64 = reader.result as string
        
        setUploadProgress(100)
        clearInterval(progressInterval)
        
        sendMessage(base64)
        
        setUploadedFile(null)
        setUploadProgress(0)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      }
      reader.readAsDataURL(file)
    } catch {
      clearInterval(progressInterval)
      setError('Failed to upload file')
      setTimeout(clearError, 5000)
      setUploadedFile(null)
      setUploadProgress(0)
    }
  }, [setError, clearError, setUploadedFile, setUploadProgress, sendMessage])
  
  const handlePaste = useCallback(async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items
    if (!items) return
    
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault()
        const file = item.getAsFile()
        if (file) {
          const syntheticEvent = {
            target: { files: [file] }
          } as unknown as React.ChangeEvent<HTMLInputElement>
          handleFileUpload(syntheticEvent)
        }
        break
      }
    }
  }, [handleFileUpload])
  
  const handlePersonasContinue = useCallback((selectedPersonas: string[]) => {
    const personaMessage = `I'll research for these personas: ${selectedPersonas.join(', ')}. You can still modify the personas if needed, or I can proceed with the research.`
    addMessage({ text: personaMessage, isUser: false })
    
    setPersonas(prev => prev.map(p => ({ ...p, confirmed: selectedPersonas.includes(p.role) })))
    
    // Get selected attributes from the current personas
    const selectedAttributes = new Set(['name', 'age', 'income', 'story']) // Core attributes always included
    personas.forEach(persona => {
      if (selectedPersonas.includes(persona.role) && persona.attributes) {
        persona.attributes.forEach(attr => {
          if (attr.selected && !attr.isCore) {
            selectedAttributes.add(attr.id)
          }
        })
      }
    })
    
    setConversationState({
      ...conversationState!,
      phase: 'persona_refinement_possible',
      selectedPersonas,
      selectedAttributes: Array.from(selectedAttributes),
      personas: personas,
      personaConfirmedAt: Date.now()
    })
  }, [addMessage, setPersonas, setConversationState, conversationState, personas])
  
  const handleSuggestionClick = useCallback((question: string) => {
    sendMessage(question)
  }, [sendMessage])
  
  const handleUrlSubmit = useCallback((value: string) => {
    setShowUrlInput(false)
    sendMessage(value)
  }, [setShowUrlInput, sendMessage])
  
  const initializeChat = useCallback((initialMessage: string) => {
    console.log('initializeChat called with:', initialMessage)
    // Create a completely fresh session (this also clears UI state and sets clean conversation state)
    const useCase = getUseCaseFromMessage(initialMessage)
    createFreshSession(initialMessage, useCase)
    
    // Add the initial message to the fresh session
    addMessage({ text: `I want to do ${initialMessage}`, isUser: true })
    
    // Add loading message for the initial request
    addMessage({ text: "Getting started with your research...", isUser: false, isLoading: true })
    setIsLoading(true)
    clearError()
    
    // Send the message without any existing state (fresh start)
    setTimeout(async () => {
      try {
        const response = await fetch('/api/chat/agentic', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: `I want to do ${initialMessage}`,
            sessionId: null, // Force fresh session on the backend too
            state: null // No existing state
          }),
        })
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        
        const data = await response.json()
        
        // Update conversation state if provided
        if (data.state) {
          setConversationState(data.state)
        }
        
        // Update study title if provided
        if (data.studyTitle) {
          setStudyTitle(data.studyTitle)
        }
        
        // Handle different response types
        if (data.response === 'url_input_required') {
          updateLastMessage({
            text: "I'll help you test your landing page! Please share the URL or upload a screenshot of the page you'd like me to analyze.",
            isUser: false,
            isLoading: false
          })
          setShowUrlInput(true)
        } else if (data.response === 'persona_selection') {
          // Handle persona selection (already handled above)
          console.log('[initializeChat] Skipping message update for persona_selection')
        } else {
          // Check if the response is asking for a URL
          const isAskingForUrl = data.response && (
            data.response.toLowerCase().includes('url') && 
            data.response.toLowerCase().includes('landing page') &&
            data.response.includes('?')
          )
          
          if (isAskingForUrl) {
            updateLastMessage({
              text: data.response,
              isUser: false,
              isLoading: false
            })
            setShowUrlInput(true)
          } else {
            // Update the loading message with the response
            console.log('Updating message with API response:', data.response)
            updateLastMessage({
              text: data.response,
              isUser: false,
              isLoading: false,
              suggestedQuestions: data.suggestedQuestions
            })
          }
        }
        
      } catch (err) {
        console.error('Initialization error:', err)
        setError(err instanceof Error ? err.message : 'An error occurred')
        updateLastMessage({
          text: "I'm sorry, I encountered an error. Please try again later.",
          isUser: false,
          isLoading: false
        })
      } finally {
        setIsLoading(false)
      }
    }, 100)
  }, [
    createFreshSession, 
    addMessage,
    updateLastMessage,
    setConversationState,
    setIsLoading,
    setError,
    clearError,
    setShowUrlInput
  ])
  
  return {
    // State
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
    studyTitle: session?.customTitle || session?.studyTitle, // Prefer custom title over generated
    isGeneratingTitle: session?.isGeneratingTitle || false,
    isNewStudy: session?.isNewStudy || false,
    
    // Actions
    sendMessage,
    setInputText,
    togglePersonaSelection,
    togglePersonaAttribute,
    updatePersona,
    handleFileUpload,
    handlePaste,
    handlePersonasContinue,
    handleSuggestionClick,
    handleUrlSubmit,
    initializeChat,
    setStudyTitle,
    setCustomTitle,
    setIsGeneratingTitle,
    setIsNewStudy,
  }
}