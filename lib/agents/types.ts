import { z } from 'zod'

// Research context schema
export const ResearchContextSchema = z.object({
  // What is being researched
  researchSubject: z.string().optional(),
  
  // Who is the target audience
  targetAudience: z.string().optional(),
  
  // What are the goals
  researchGoals: z.array(z.string()).default([]),
  
  // Current understanding level
  currentUnderstanding: z.enum(['none', 'basic', 'intermediate', 'advanced']).default('none'),
  
  // Specific questions they want answered
  keyQuestions: z.array(z.string()).default([]),
  
  // Constraints or requirements
  constraints: z.array(z.string()).default([]),
  
  // Research type
  researchType: z.enum(['discovery', 'problem-validation', 'solution-validation', 'landing-page-url', 'landing-page-screenshot']).optional(),
  
  // Is context complete enough to proceed
  isContextComplete: z.boolean().default(false),
  
  // Missing information
  missingInfo: z.array(z.string()).default([]),
  
  // Domain context from preliminary research
  domainContext: z.string().optional(),
  
  // Website analysis fields
  websiteUrl: z.string().optional(),
  websiteDescription: z.string().optional(),
  screenshotUrl: z.string().optional()
})

export type ResearchContext = z.infer<typeof ResearchContextSchema>

// Conversation state
export const ConversationStateSchema = z.object({
  phase: z.enum([
    'greeting',
    'intent_classification',
    'context_gathering',
    'awaiting_comprehensive_response',
    'context_confirmation',
    'research_ready',
    'research_in_progress',
    'deep_research',
    'presenting_findings'
  ]),
  context: ResearchContextSchema,
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string()
  })),
  lastUserInput: z.string(),
  clarificationAttempts: z.number().default(0),
  researchFindings: z.any().optional()
})

export type ConversationState = z.infer<typeof ConversationStateSchema>

// Agent response types
export interface AgentResponse {
  message: string
  suggestedQuestions?: string[]
  isComplete?: boolean
  nextPhase?: ConversationState['phase']
  personas?: Array<{
    role: string
    relevance?: string
    preSelected?: boolean
  }>
}

// Intent classification result
export interface IntentClassification {
  intent: 'research' | 'question' | 'confirmation' | 'clarification' | 'other'
  confidence: number
  extractedInfo?: Partial<ResearchContext>
}