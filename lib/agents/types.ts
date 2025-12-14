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
    'persona_refinement_possible',
    'persona_generation',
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
  researchFindings: z.any().optional(),
  selectedPersonas: z.array(z.string()).optional(),
  personaConfirmedAt: z.number().optional(),
  personaRefinementRequest: z.string().nullable().optional(),
  domainResearch: z.any().optional(),
  detailedPersonas: z.any().optional(),
  personas: z.array(z.object({
    role: z.string(),
    relevance: z.string().optional(),
    preSelected: z.boolean().optional(),
    selected: z.boolean().optional(),
    attributes: z.array(z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().optional(),
      selected: z.boolean().optional(),
      isCore: z.boolean().optional(),
      category: z.string().optional(),
      importance: z.string().optional()
    })).optional()
  })).optional(),
  selectedAttributes: z.array(z.string()).optional()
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
    attributes?: Array<{
      id: string
      name: string
      description?: string
      selected?: boolean
    }>
  }>
  detailedPersonas?: {
    personas: Array<{
      role: string
      attributes: Record<string, string>
      contextAttributes?: Array<{
        id: string
        name: string
        value: string
      }>
    }>
    suggestedAttributes?: Array<{
      id: string
      name: string
      description: string
      rationale: string
    }>
  }
}

// Intent classification result
export interface IntentClassification {
  intent: 'research' | 'question' | 'confirmation' | 'clarification' | 'other'
  confidence: number
  extractedInfo?: Partial<ResearchContext>
}