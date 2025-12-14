import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { devtools, persist } from 'zustand/middleware'

export interface Message {
  id: string
  text: string
  isUser: boolean
  isLoading?: boolean
  timestamp: number
  suggestedQuestions?: string[]
  personas?: Array<{
    role: string
    relevance?: string
    preSelected?: boolean
  }>
}

export interface ConversationContext {
  researchType?: string
  researchGoals?: string[]
  websiteUrl?: string
  websiteDescription?: string
  screenshotUrl?: string
  researchSubject?: string
  [key: string]: unknown
}

export interface ConversationHistoryItem {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

export interface ConversationState {
  phase: string
  context: ConversationContext
  conversationHistory: ConversationHistoryItem[]
  lastUserInput: string
  clarificationAttempts: number
  selectedPersonas?: string[]
  personaConfirmedAt?: number
  personaRefinementRequest?: string | null
}

export interface ChatSession {
  id: string
  messages: Message[]
  conversationState: ConversationState | null
  createdAt: number
  updatedAt: number
  metadata: {
    useCase: string
    initialMessage: string
  }
  studyTitle?: string
  customTitle?: string // User-provided title
  isGeneratingTitle?: boolean
  isNewStudy?: boolean
}

export interface PersonaAttribute {
  id: string
  name: string
  description?: string
  selected?: boolean
}

export interface Persona {
  role: string
  relevance?: string
  preSelected?: boolean
  confirmed?: boolean
  selected?: boolean
  attributes?: PersonaAttribute[]
  // Context alignment
  studyRelevance?: string
  researchFocus?: string[]
}

interface ChatStore {
  // Current session
  currentSessionId: string | null
  sessions: Record<string, ChatSession>
  
  // UI state
  inputText: string
  isLoading: boolean
  error: string | null
  showPersonaSelection: boolean
  showUrlInput: boolean
  personas: Persona[]
  isLoadingPersonas: boolean
  uploadedFile: File | null
  uploadProgress: number
  
  // Actions
  createSession: (initialMessage: string, useCase: string) => string
  createFreshSession: (initialMessage: string, useCase: string) => string
  setCurrentSession: (sessionId: string) => void
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void
  updateLastMessage: (updates: Partial<Message>) => void
  setConversationState: (state: ConversationState) => void
  setInputText: (text: string) => void
  setIsLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setShowPersonaSelection: (show: boolean) => void
  setShowUrlInput: (show: boolean) => void
  setPersonas: (personas: Persona[]) => void
  addPersonas: (newPersonas: Persona[]) => void
  updatePersona: (role: string, updates: Partial<Persona>) => void
  togglePersonaSelection: (role: string) => void
  togglePersonaAttribute: (role: string, attributeId: string) => void
  setIsLoadingPersonas: (loading: boolean) => void
  setUploadedFile: (file: File | null) => void
  setUploadProgress: (progress: number) => void
  clearError: () => void
  reset: () => void
  setStudyTitle: (title: string) => void
  setCustomTitle: (title: string) => void
  setIsGeneratingTitle: (generating: boolean) => void
  setIsNewStudy: (isNew: boolean) => void
  
  // Getters
  getCurrentSession: () => ChatSession | null
  getCurrentMessages: () => Message[]
}

const initialState = {
  currentSessionId: null,
  sessions: {},
  inputText: '',
  isLoading: false,
  error: null,
  showPersonaSelection: false,
  showUrlInput: false,
  personas: [],
  isLoadingPersonas: false,
  uploadedFile: null,
  uploadProgress: 0,
}

export const useChatStore = create<ChatStore>()(
  devtools(
    persist(
      immer((set, get) => ({
        ...initialState,
        
        createSession: (initialMessage: string, useCase: string) => {
          const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          const now = Date.now()
          
          set((state) => {
            // Always clear UI state when creating a new session
            state.showPersonaSelection = false
            state.showUrlInput = false
            state.personas = []
            state.isLoadingPersonas = false
            state.error = null
            state.isLoading = false
            state.inputText = ''
            
            state.sessions[sessionId] = {
              id: sessionId,
              messages: [],
              conversationState: null,
              createdAt: now,
              updatedAt: now,
              metadata: {
                useCase,
                initialMessage,
              },
              isNewStudy: true, // Start as new study
            }
            state.currentSessionId = sessionId
          })
          
          return sessionId
        },

        createFreshSession: (initialMessage: string, useCase: string) => {
          const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          const now = Date.now()
          
          set((state) => {
            // Clear ALL sessions to ensure a completely fresh start
            state.sessions = {}
            
            // Reset all UI state
            state.showPersonaSelection = false
            state.showUrlInput = false
            state.personas = []
            state.isLoadingPersonas = false
            state.error = null
            state.isLoading = false
            state.inputText = ''
            
            // Create the new session with completely clean state
            state.sessions[sessionId] = {
              id: sessionId,
              messages: [],
              conversationState: {
                phase: 'context_gathering',
                context: {},
                conversationHistory: [],
                lastUserInput: '',
                clarificationAttempts: 0
              },
              createdAt: now,
              updatedAt: now,
              metadata: {
                useCase,
                initialMessage,
              },
              isNewStudy: true, // Start as new study
            }
            state.currentSessionId = sessionId
          })
          
          return sessionId
        },
        
        setCurrentSession: (sessionId: string) =>
          set((state) => {
            if (state.sessions[sessionId]) {
              state.currentSessionId = sessionId
              // Reset UI state when switching sessions
              state.showPersonaSelection = false
              state.showUrlInput = false
              state.personas = []
              state.error = null
              state.inputText = ''
            }
          }),
        
        addMessage: (message: Omit<Message, 'id' | 'timestamp'>) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            const newMessage: Message = {
              ...message,
              id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              timestamp: Date.now(),
            }
            
            state.sessions[sessionId].messages.push(newMessage)
            state.sessions[sessionId].updatedAt = Date.now()
          }),
        
        updateLastMessage: (updates: Partial<Message>) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            const messages = state.sessions[sessionId].messages
            if (messages.length === 0) return
            
            const lastIndex = messages.length - 1
            state.sessions[sessionId].messages[lastIndex] = {
              ...messages[lastIndex],
              ...updates,
            }
            state.sessions[sessionId].updatedAt = Date.now()
          }),
        
        setConversationState: (conversationState: ConversationState) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            state.sessions[sessionId].conversationState = conversationState
            state.sessions[sessionId].updatedAt = Date.now()
          }),
        
        setInputText: (text: string) =>
          set((state) => {
            state.inputText = text
          }),
        
        setIsLoading: (loading: boolean) =>
          set((state) => {
            state.isLoading = loading
          }),
        
        setError: (error: string | null) =>
          set((state) => {
            state.error = error
          }),
        
        setShowPersonaSelection: (show: boolean) =>
          set((state) => {
            state.showPersonaSelection = show
          }),
        
        setShowUrlInput: (show: boolean) =>
          set((state) => {
            state.showUrlInput = show
          }),
        
        setPersonas: (personas: Persona[]) =>
          set((state) => {
            state.personas = personas
          }),

        addPersonas: (newPersonas: Persona[]) =>
          set((state) => {
            // Merge new personas with existing ones, avoiding duplicates
            const existingRoles = new Set(state.personas.map(p => p.role))
            const uniqueNewPersonas = newPersonas.filter(p => !existingRoles.has(p.role))
            state.personas = [...state.personas, ...uniqueNewPersonas]
          }),

        updatePersona: (role: string, updates: Partial<Persona>) =>
          set((state) => {
            const index = state.personas.findIndex(p => p.role === role)
            if (index !== -1) {
              state.personas[index] = { ...state.personas[index], ...updates }
            }
          }),

        togglePersonaSelection: (role: string) =>
          set((state) => {
            const index = state.personas.findIndex(p => p.role === role)
            if (index !== -1) {
              state.personas[index].selected = !state.personas[index].selected
            }
          }),

        togglePersonaAttribute: (role: string, attributeId: string) =>
          set((state) => {
            const personaIndex = state.personas.findIndex(p => p.role === role)
            if (personaIndex !== -1 && state.personas[personaIndex].attributes) {
              const attrIndex = state.personas[personaIndex].attributes!.findIndex(a => a.id === attributeId)
              if (attrIndex !== -1) {
                state.personas[personaIndex].attributes![attrIndex].selected = 
                  !state.personas[personaIndex].attributes![attrIndex].selected
              }
            }
          }),
        
        setIsLoadingPersonas: (loading: boolean) =>
          set((state) => {
            state.isLoadingPersonas = loading
          }),
        
        setUploadedFile: (file: File | null) =>
          set((state) => {
            state.uploadedFile = file
          }),
        
        setUploadProgress: (progress: number) =>
          set((state) => {
            state.uploadProgress = progress
          }),
        
        clearError: () =>
          set((state) => {
            state.error = null
          }),
        
        reset: () =>
          set((state) => {
            Object.assign(state, initialState)
          }),

        setStudyTitle: (title: string) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            state.sessions[sessionId].studyTitle = title
            state.sessions[sessionId].isNewStudy = false // No longer a new study once title is generated
            state.sessions[sessionId].updatedAt = Date.now()
          }),

        setCustomTitle: (title: string) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            state.sessions[sessionId].customTitle = title
            state.sessions[sessionId].isNewStudy = false // No longer a new study once custom title is set
            state.sessions[sessionId].updatedAt = Date.now()
          }),

        setIsGeneratingTitle: (generating: boolean) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            state.sessions[sessionId].isGeneratingTitle = generating
            state.sessions[sessionId].updatedAt = Date.now()
          }),

        setIsNewStudy: (isNew: boolean) =>
          set((state) => {
            const sessionId = state.currentSessionId
            if (!sessionId || !state.sessions[sessionId]) return
            
            state.sessions[sessionId].isNewStudy = isNew
            state.sessions[sessionId].updatedAt = Date.now()
          }),
        
        getCurrentSession: () => {
          const state = get()
          return state.currentSessionId ? state.sessions[state.currentSessionId] : null
        },
        
        getCurrentMessages: () => {
          const session = get().getCurrentSession()
          return session ? session.messages : []
        },
      })),
      {
        name: 'chat-storage-v2', // Changed version to force reset
        partialize: (state) => ({
          sessions: state.sessions,
          currentSessionId: state.currentSessionId,
        }),
        skipHydration: true,
      }
    ),
    {
      name: 'ChatStore',
    }
  )
)

// Selectors
export const selectCurrentSession = (state: ChatStore) => 
  state.currentSessionId ? state.sessions[state.currentSessionId] : null

export const selectCurrentMessages = (state: ChatStore) => {
  const session = selectCurrentSession(state)
  return session ? session.messages : []
}

export const selectConversationState = (state: ChatStore) => {
  const session = selectCurrentSession(state)
  return session ? session.conversationState : null
}

export const selectIsPersonaRefinementPhase = (state: ChatStore) => {
  const conversationState = selectConversationState(state)
  return conversationState?.phase === 'persona_refinement_possible' || 
         state.showPersonaSelection
}