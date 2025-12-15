// Adapter to convert new API responses to match the existing UI expectations
import { TitleGenerator } from '../services/title-generator'

interface NewAPIResponse {
  success: boolean
  personas?: Array<{
    id: string
    role: string
    description: string
    relevance: string
    summary: string
    goals: string[]
    painPoints: string[]
    useCases: string[]
    preSelected?: boolean
    attributes?: any[]
  }>
  metadata?: {
    industry?: string
    context?: string
    landingPageSummary?: string
    screenshot?: {
      url: string
      screenshotUrl: string
      timestamp: string
    }
    researchInsights?: {
      findings: any[]
      marketSegments: string[]
      userPainPoints: string[]
      competitiveLandscape: string[]
    }
    duration?: number
    model?: string
    steps?: string[]
  }
  error?: string
}

interface OldAPIResponse {
  response: string
  suggestedQuestions?: string[]
  isComplete: boolean
  state: any
  phase: string
  personas?: any[]
  studyTitle?: string
  context: {
    researchSubject: string
    targetAudience: string
    researchGoals: string[]
    isComplete: boolean
  }
  debug?: any
}

export async function adaptNewAPIResponse(
  newResponse: NewAPIResponse,
  originalInput: string,
  currentState?: any
): Promise<OldAPIResponse> {
  // Check if this is an image upload
  const isImageUpload = originalInput.startsWith('data:image/')
  
  // Check if this is an initial request for testing a landing page
  const lowerInput = originalInput.toLowerCase()
  const isTestRequest = lowerInput.includes('test') && lowerInput.includes('landing page')
  
  // Don't prompt for URL if we already have an image or URL
  if (isTestRequest && !lowerInput.includes('http') && !lowerInput.includes('.com') && !isImageUpload) {
    // Return a response that prompts for URL input
    return {
      response: 'url_input_required',
      suggestedQuestions: [],
      isComplete: false,
      state: currentState || {
        phase: 'awaiting_comprehensive_response',
        context: {
          researchType: 'landing-page-url',
          researchSubject: originalInput,
          targetAudience: '',
          researchGoals: ['Test landing page effectiveness'],
          keyQuestions: [],
          isContextComplete: false
        },
        conversationHistory: [],
        lastUserInput: originalInput,
        clarificationAttempts: 0
      },
      phase: 'awaiting_comprehensive_response',
      context: {
        researchSubject: originalInput,
        targetAudience: '',
        researchGoals: ['Test landing page effectiveness'],
        isComplete: false
      }
    }
  }
  
  if (!newResponse.success || !newResponse.personas) {
    throw new Error(newResponse.error || 'Failed to generate personas')
  }
  
  // Detect if input is a URL or image
  const isUrl = originalInput.includes('http') || originalInput.includes('.com') || originalInput.includes('www.')
  
  // Create or update the state object
  const adaptedState = {
    ...currentState,
    phase: 'context_confirmation',
    context: {
      ...(currentState?.context || {}),
      researchType: isImageUpload ? 'landing-page-screenshot' : (isUrl ? 'landing-page-url' : 'general-research'),
      researchSubject: isImageUpload ? 'Landing page screenshot' : originalInput,
      websiteUrl: isUrl ? originalInput : currentState?.context?.websiteUrl,
      targetAudience: newResponse.metadata?.context || currentState?.context?.targetAudience || 'General audience',
      researchGoals: ['Identify user personas', 'Understand target audience'],
      keyQuestions: [],
      isContextComplete: true,
      domainContext: newResponse.metadata?.context || '',
      // Always update screenshot and landing page summary from the new response
      screenshotUrl: newResponse.metadata?.screenshot?.screenshotUrl || currentState?.context?.screenshotUrl,
      websiteDescription: newResponse.metadata?.landingPageSummary || currentState?.context?.websiteDescription
    },
    conversationHistory: currentState?.conversationHistory || [],
    lastUserInput: originalInput,
    clarificationAttempts: currentState?.clarificationAttempts || 0
  }
  
  // Generate a study title using AI based on the gathered context
  let studyTitle = 'User Research Study' // Fallback
  
  // Only generate title if we have valid context and API key
  if (process.env.OPENAI_API_KEY) {
    try {
      const titleGenerator = new TitleGenerator(process.env.OPENAI_API_KEY)
      studyTitle = await titleGenerator.generateTitle({
        researchSubject: originalInput.startsWith('data:image/') 
          ? 'Landing page screenshot analysis' 
          : originalInput,
        researchType: adaptedState.context.researchType,
        websiteUrl: adaptedState.context.websiteUrl,
        researchGoals: adaptedState.context.researchGoals,
        currentUnderstanding: newResponse.metadata?.landingPageSummary || newResponse.metadata?.context
      })
      console.log('[Title Generation] Generated title:', studyTitle)
    } catch (error) {
      console.error('[Title Generation] Failed to generate title:', error)
      // Fall back to simple title generation
      studyTitle = generateStudyTitle(originalInput, newResponse.metadata?.industry)
    }
  } else {
    // Use simple fallback if no API key
    studyTitle = generateStudyTitle(originalInput, newResponse.metadata?.industry)
  }
  
  // Convert personas to match existing format
  const convertedPersonas = newResponse.personas.map(persona => ({
    ...persona,
    // Add any missing fields expected by the existing UI
    userJourney: persona.useCases.join(' → '),
    needsSolved: persona.painPoints.join(', '),
    decisionFactors: persona.goals.slice(0, 3).join(', '),
    usagePattern: 'Regular usage',
    attributes: persona.attributes || []
  }))
  
  return {
    response: 'persona_selection',
    suggestedQuestions: generateSuggestedQuestions(newResponse.metadata?.industry),
    isComplete: true,
    state: adaptedState,
    phase: 'context_confirmation',
    personas: convertedPersonas,
    studyTitle,
    context: {
      researchSubject: originalInput,
      targetAudience: newResponse.metadata?.context || 'Target users',
      researchGoals: ['Understand user needs', 'Identify key personas'],
      isComplete: true
    },
    // Add comprehensive analysis data for UI
    landingPageSummary: newResponse.metadata?.landingPageSummary,
    screenshot: newResponse.metadata?.screenshot,
    researchInsights: newResponse.metadata?.researchInsights,
    analysisSteps: newResponse.metadata?.steps,
    debug: {
      apiVersion: 'intelligent-gpt5.2',
      duration: newResponse.metadata?.duration,
      industry: newResponse.metadata?.industry,
      model: newResponse.metadata?.model,
      stepsCompleted: newResponse.metadata?.steps?.length || 0
    }
  }
}

function generateStudyTitle(input: string, industry?: string): string {
  // Check if it's an image upload
  if (input.startsWith('data:image/')) {
    return industry ? `${industry} Landing Page Analysis` : 'Landing Page Persona Analysis'
  }
  
  // Extract domain from URL if applicable
  if (input.includes('://')) {
    try {
      const url = new URL(input)
      const domain = url.hostname.replace('www.', '').split('.')[0]
      return `${capitalize(domain)} User Research`
    } catch {
      // Invalid URL, continue with text
    }
  }
  
  // Use industry if available
  if (industry) {
    return `${industry} Persona Analysis`
  }
  
  // Generate from input text
  const words = input.toLowerCase().split(' ').filter(w => w.length > 3)
  const mainWords = words.slice(0, 3).map(capitalize).join(' ')
  return mainWords ? `${mainWords} Research` : 'User Persona Research'
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

function generateSuggestedQuestions(industry?: string): string[] {
  const baseQuestions = [
    'Can you add more technical roles?',
    'What about international users?',
    'Include decision makers?'
  ]
  
  if (industry?.toLowerCase().includes('travel')) {
    return [
      'What about business travelers?',
      'Include property managers?',
      'Add international tourists?'
    ]
  } else if (industry?.toLowerCase().includes('tech')) {
    return [
      'Include DevOps roles?',
      'What about enterprise users?',
      'Add startup founders?'
    ]
  }
  
  return baseQuestions
}