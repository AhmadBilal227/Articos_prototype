// Simple types for the application

export interface ConversationState {
  phase: string
  context: any
  conversationHistory: any[]
  lastUserInput: string
  clarificationAttempts: number
  [key: string]: any
}

export interface ResearchContext {
  researchType?: string
  researchGoals?: string[]
  websiteUrl?: string
  websiteDescription?: string
  screenshotUrl?: string
  researchSubject?: string
  [key: string]: unknown
}