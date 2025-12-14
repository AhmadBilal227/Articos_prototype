import { NextRequest, NextResponse } from 'next/server'
import { ConversationOrchestrator } from '@/lib/agents/orchestrator'
import { getSessionStorage } from '@/lib/services/session-storage'
import { PersonaPipelineLogger } from '@/lib/agents/persona-pipeline-logger'
import { storeLogger } from '../debug/route'

export const runtime = 'nodejs' // Using Node.js runtime for better compatibility with LangChain

// Use session storage service (handles TTL and memory management)
const sessionStorage = getSessionStorage()

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  let logger: PersonaPipelineLogger | null = null
  
  try {
    const { message, sessionId, state } = await request.json()
    console.log('Received request:', { message, sessionId, state })
    
    // Initialize pipeline logger
    logger = new PersonaPipelineLogger(sessionId || 'default')
    logger.logDebugInfo('api_request', 'Processing chat request', { message, sessionId, hasState: !!state })

    if (!message) {
      logger.logDebugInfo('api_request', 'Missing message in request', {})
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    // Check API keys and create fallback personas if missing
    const openaiApiKey = process.env.OPENAI_API_KEY
    const tavilyApiKey = process.env.TAVILY_API_KEY
    const screenshotKey = process.env.SCREENSHOTONE_ACCESS_KEY
    
    // Validate API keys
    const hasValidOpenAI = !!(openaiApiKey && openaiApiKey !== 'your_openai_api_key_here')
    const hasValidTavily = !!(tavilyApiKey && tavilyApiKey !== 'your_tavily_api_key_here')
    const hasValidScreenshot = !!(screenshotKey && screenshotKey !== 'your_screenshotone_access_key_here')
    
    logger.logApiKeyValidation(hasValidOpenAI, hasValidTavily, hasValidScreenshot)
    
    if (!hasValidOpenAI) {
      const missingKeys = ['OPENAI_API_KEY']
      if (!hasValidTavily) missingKeys.push('TAVILY_API_KEY')
      logger.logApiKeyError(missingKeys)
      
      console.warn('[API] Missing or invalid OPENAI_API_KEY - using fallback persona generation')
      const fallbackResult = await handleFallbackPersonaGeneration(message, sessionId, state, logger)
      
      // Return the fallback result directly (it's already formatted)
      return NextResponse.json(fallbackResult.body)
    }
    
    if (!hasValidTavily) {
      logger.logResearchFallback(message, 'Missing TAVILY_API_KEY')
      console.warn('[API] Missing or invalid TAVILY_API_KEY - using basic persona generation')
      // Continue with OpenAI-only generation (no web research)
    }

    // Initialize orchestrator with available API keys
    console.log('[API] Initializing orchestrator with:', {
      hasOpenAI: !!openaiApiKey,
      hasTavily: !!tavilyApiKey
    })
    const orchestrator = new ConversationOrchestrator(
      openaiApiKey,
      tavilyApiKey || undefined,
      logger
    )

    // Get or create session state
    const currentSessionId = sessionId || 'default'
    const currentState = state || sessionStorage.getSession(currentSessionId)

    // Process the message
    const { response, state: newState } = await orchestrator.processMessage(
      message,
      currentState
    )

    // Generate title only after URL submission or screenshot upload (sufficient context)
    let studyTitle = undefined
    if (newState.context && 
        newState.context.websiteUrl && // Require actual URL, not just research subject
        !currentState?.studyTitle && 
        !currentState?.customTitle &&
        newState.phase !== 'awaiting_comprehensive_response') { // Don't generate during initial phase
      try {
        studyTitle = await orchestrator.generateStudyTitle(newState.context)
        console.log('[API] Generated title:', studyTitle)
      } catch (error) {
        console.error('[API] Title generation failed:', error)
      }
    }

    // Store updated state with session management
    if (sessionId) {
      sessionStorage.setSession(sessionId, newState)
    }

    // Log the response details
    const totalDuration = Date.now() - startTime
    logger?.logDebugInfo('api_response', 'Response prepared', {
      responseType: response.message,
      hasPersonas: !!response.personas,
      personaCount: response.personas?.length,
      phase: newState.phase,
      totalDuration
    })

    // Add final pipeline logging
    if (response.personas && logger) {
      logger.logPipelineComplete(response.personas, totalDuration, 'orchestrator')
      // Store logger for debugging access
      storeLogger(sessionId ?? 'default', logger)
    }
    
    // Return response with state and optional debug info
    const responseBody: any = {
      response: response.message,
      suggestedQuestions: response.suggestedQuestions,
      isComplete: response.isComplete,
      state: newState,
      phase: newState.phase,
      personas: response.personas,
      studyTitle: studyTitle,
      context: {
        researchSubject: newState.context.researchSubject,
        targetAudience: newState.context.targetAudience,
        researchGoals: newState.context.researchGoals,
        isComplete: newState.context.isContextComplete
      }
    }

    // Add debug information if available
    if (logger) {
      const pipelineStatus = logger.getPipelineStatus()
      responseBody.debug = {
        pipelineStatus,
        totalDuration,
        capabilities: logger.getCurrentCapabilities(),
        recommendations: logger.generateRecommendations()
      }
    }
    
    return NextResponse.json(responseBody)
  } catch (error) {
    const totalDuration = Date.now() - startTime
    logger?.logDebugInfo('api_error', 'Request failed', { error: error instanceof Error ? error.message : 'Unknown error', totalDuration })
    
    console.error('[API] Agentic chat error:', error)
    
    // Try fallback persona generation on error
    if (error instanceof Error && error.message.includes('API key')) {
      console.warn('[API] API key error - attempting fallback generation')
      // These variables should be available from the try block
      const { message: msg, sessionId: sid, state: st } = await request.json()
      const fallbackResult = await handleFallbackPersonaGeneration(msg, sid, st, logger || undefined)
      return NextResponse.json(fallbackResult.body)
    }
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error',
        debug: logger ? { pipelineStatus: logger.getPipelineStatus() } : undefined
      },
      { status: 500 }
    )
  }
}

// Fallback persona generation when API keys are missing
async function handleFallbackPersonaGeneration(
  message: string,
  sessionId?: string,
  state?: any,
  logger?: PersonaPipelineLogger
) {
  const startTime = Date.now()
  logger?.logDebugInfo('fallback_generation', 'Starting fallback persona generation', { message })
  
  // Extract URL or domain from message
  const urlMatch = message.match(/https?:\/\/[^\s]+|www\.[^\s]+|[^\s]+\.com[^\s]*/i)
  const url = urlMatch ? urlMatch[0] : null
  
  if (url) {
    logger?.logUrlAnalysisStart(url, 'fallback')
  }
  
  // Generate context-specific personas based on domain or content type
  logger?.logPersonaGenerationStart('fallback', { researchSubject: url || message })
  const personas = generateContextSpecificPersonas(url, message)
  const duration = Date.now() - startTime
  
  logger?.logFallbackPersonaGeneration(personas, 'API keys not configured')
  
  // Create basic state
  const fallbackState = state || {
    phase: 'context_confirmation',
    context: {
      researchType: url ? 'landing-page-url' : 'general-research',
      researchSubject: url || 'Business analysis',
      websiteUrl: url,
      domainContext: 'Fallback analysis without API access'
    },
    conversationHistory: [],
    lastUserInput: message,
    clarificationAttempts: 0
  }

  // Log completion
  logger?.logPipelineComplete(personas, duration, 'fallback')
  
  // Store logger for debugging
  if (logger) {
    storeLogger(sessionId ?? 'default', logger)
  }
  
  const responseBody: any = {
    response: 'persona_selection',
    suggestedQuestions: [],
    isComplete: true,
    state: fallbackState,
    phase: fallbackState.phase,
    personas: personas,
    context: {
      researchSubject: fallbackState.context.researchSubject,
      targetAudience: 'General business audience',
      researchGoals: ['Understand users', 'Identify personas'],
      isComplete: true
    },
    fallbackMode: true,
    fallbackReason: 'API keys not configured - using basic persona templates'
  }

  // Add debug info if logger available
  if (logger) {
    const pipelineStatus = logger.getPipelineStatus()
    responseBody.debug = {
      pipelineStatus,
      totalDuration: duration,
      method: 'fallback',
      capabilities: ['Domain Analysis', 'Template Personas', 'Basic Attributes']
    }
  }
  
  return { body: responseBody }
}

// Generate intelligent fallback personas based on domain analysis
function generateContextSpecificPersonas(url: string | null, message: string) {
  const messageText = message.toLowerCase()
  let domain = ''
  let industry = 'business'
  
  // Extract domain and infer industry
  if (url) {
    try {
      const hostname = url.includes('://') ? new URL(url).hostname : url.replace('www.', '')
      domain = hostname.replace('www.', '')
      
      // Industry detection based on domain keywords
      if (domain.includes('art') || domain.includes('gallery') || domain.includes('museum')) {
        industry = 'arts'
      } else if (domain.includes('shop') || domain.includes('store') || domain.includes('buy')) {
        industry = 'ecommerce'
      } else if (domain.includes('tech') || domain.includes('app') || domain.includes('soft')) {
        industry = 'technology'
      } else if (domain.includes('health') || domain.includes('med') || domain.includes('care')) {
        industry = 'healthcare'
      } else if (domain.includes('edu') || domain.includes('learn') || domain.includes('course')) {
        industry = 'education'
      }
    } catch (e) {
      console.warn('[Fallback] Could not parse URL:', url)
    }
  }
  
  // Message context analysis
  if (messageText.includes('art') || messageText.includes('gallery') || messageText.includes('creative')) {
    industry = 'arts'
  } else if (messageText.includes('shop') || messageText.includes('ecommerce') || messageText.includes('product')) {
    industry = 'ecommerce'
  } else if (messageText.includes('saas') || messageText.includes('software') || messageText.includes('app')) {
    industry = 'technology'
  }
  
  console.log('[Fallback] Detected industry:', industry, 'for domain:', domain)
  
  // Generate industry-specific personas
  const personaTemplates = getIndustryPersonas(industry, domain)
  
  return personaTemplates.map((template, index) => ({
    id: `fallback-${index}`,
    role: template.role,
    relevance: template.relevance,
    preSelected: template.preSelected,
    userJourney: template.userJourney,
    needsSolved: template.needsSolved,
    attributes: generateBasicAttributes(template.role, industry)
  }))
}

// Industry-specific persona templates
function getIndustryPersonas(industry: string, domain: string) {
  const templates = {
    arts: [
      {
        role: 'Art Collector',
        relevance: 'Primary buyer and decision maker for art purchases',
        preSelected: true,
        userJourney: 'Discovers artists → Reviews portfolio → Evaluates investment potential → Makes purchase decision',
        needsSolved: ['Finding quality artwork', 'Verifying authenticity', 'Investment value assessment']
      },
      {
        role: 'Gallery Director',
        relevance: 'Curates exhibitions and manages gallery operations',
        preSelected: true,
        userJourney: 'Sources artists → Plans exhibitions → Markets events → Manages sales',
        needsSolved: ['Artist discovery', 'Exhibition planning', 'Audience engagement']
      },
      {
        role: 'Emerging Artist',
        relevance: 'Creates and seeks to exhibit or sell their work',
        preSelected: false,
        userJourney: 'Creates portfolio → Seeks representation → Applies to exhibitions → Builds audience',
        needsSolved: ['Portfolio presentation', 'Gallery representation', 'Audience building']
      },
      {
        role: 'Art Critic',
        relevance: 'Reviews and writes about art exhibitions and trends',
        preSelected: false,
        userJourney: 'Reviews exhibitions → Writes critiques → Influences public opinion → Builds reputation',
        needsSolved: ['Access to exclusive previews', 'Industry insights', 'Platform reach']
      },
      {
        role: 'Museum Curator',
        relevance: 'Acquires and curates art collections for institutions',
        preSelected: true,
        userJourney: 'Researches art history → Evaluates acquisitions → Develops exhibitions → Educates public',
        needsSolved: ['Historical context', 'Acquisition funding', 'Educational materials']
      }
    ],
    ecommerce: [
      {
        role: 'Online Shopper',
        relevance: 'Primary customer who makes purchase decisions',
        preSelected: true,
        userJourney: 'Discovers product → Compares options → Reads reviews → Makes purchase → Reviews experience',
        needsSolved: ['Product discovery', 'Price comparison', 'Trust and security', 'Fast delivery']
      },
      {
        role: 'Business Owner',
        relevance: 'B2B customer seeking products for their business',
        preSelected: true,
        userJourney: 'Identifies business need → Researches solutions → Evaluates vendors → Negotiates terms → Makes bulk purchase',
        needsSolved: ['Bulk pricing', 'Business accounts', 'Invoice payment', 'Return policies']
      },
      {
        role: 'Gift Buyer',
        relevance: 'Purchases products as gifts for others',
        preSelected: false,
        userJourney: 'Considers recipient → Browses gift options → Checks delivery dates → Purchases with gift wrapping',
        needsSolved: ['Gift recommendations', 'Delivery timing', 'Gift wrapping', 'Return flexibility']
      },
      {
        role: 'Bargain Hunter',
        relevance: 'Price-conscious shopper seeking deals',
        preSelected: false,
        userJourney: 'Searches for deals → Compares prices → Uses coupons → Makes strategic purchases',
        needsSolved: ['Deal discovery', 'Price tracking', 'Coupon codes', 'Sales notifications']
      }
    ],
    technology: [
      {
        role: 'Software Developer',
        relevance: 'Primary user who implements and integrates the technology',
        preSelected: true,
        userJourney: 'Evaluates tools → Tests integration → Implements solution → Monitors performance',
        needsSolved: ['Technical documentation', 'API reliability', 'Integration ease', 'Performance optimization']
      },
      {
        role: 'Product Manager',
        relevance: 'Makes strategic decisions about technology adoption',
        preSelected: true,
        userJourney: 'Identifies requirements → Evaluates solutions → Plans implementation → Measures success',
        needsSolved: ['Feature roadmaps', 'User feedback', 'Competitive analysis', 'ROI measurement']
      },
      {
        role: 'CTO',
        relevance: 'Technical decision maker for enterprise solutions',
        preSelected: false,
        userJourney: 'Defines technical strategy → Evaluates architecture → Approves investments → Oversees implementation',
        needsSolved: ['Scalability planning', 'Security compliance', 'Team productivity', 'Budget optimization']
      },
      {
        role: 'DevOps Engineer',
        relevance: 'Manages deployment and infrastructure',
        preSelected: false,
        userJourney: 'Designs infrastructure → Automates deployments → Monitors systems → Optimizes performance',
        needsSolved: ['Deployment automation', 'Monitoring tools', 'Infrastructure scaling', 'Security protocols']
      }
    ],
    healthcare: [
      {
        role: 'Healthcare Provider',
        relevance: 'Primary user delivering patient care',
        preSelected: true,
        userJourney: 'Assesses patient needs → Selects treatment → Implements care → Monitors outcomes',
        needsSolved: ['Patient management', 'Treatment efficacy', 'Workflow efficiency', 'Compliance tracking']
      },
      {
        role: 'Patient',
        relevance: 'End user receiving healthcare services',
        preSelected: true,
        userJourney: 'Experiences symptoms → Seeks care → Follows treatment → Monitors recovery',
        needsSolved: ['Access to care', 'Treatment understanding', 'Cost transparency', 'Outcome tracking']
      },
      {
        role: 'Healthcare Administrator',
        relevance: 'Manages healthcare operations and compliance',
        preSelected: false,
        userJourney: 'Plans operations → Manages resources → Ensures compliance → Optimizes costs',
        needsSolved: ['Operational efficiency', 'Regulatory compliance', 'Cost management', 'Quality metrics']
      }
    ],
    education: [
      {
        role: 'Student',
        relevance: 'Primary learner using educational resources',
        preSelected: true,
        userJourney: 'Identifies learning goals → Accesses content → Completes activities → Applies knowledge',
        needsSolved: ['Learning accessibility', 'Progress tracking', 'Skill development', 'Career preparation']
      },
      {
        role: 'Educator',
        relevance: 'Teaches and guides student learning',
        preSelected: true,
        userJourney: 'Plans curriculum → Delivers content → Assesses progress → Provides feedback',
        needsSolved: ['Curriculum resources', 'Student engagement', 'Assessment tools', 'Professional development']
      },
      {
        role: 'Administrator',
        relevance: 'Manages educational institutions and programs',
        preSelected: false,
        userJourney: 'Plans programs → Allocates resources → Ensures compliance → Measures outcomes',
        needsSolved: ['Resource allocation', 'Compliance management', 'Outcome measurement', 'Budget optimization']
      }
    ]
  }
  
  return templates[industry as keyof typeof templates] || [
    {
      role: 'Business Manager',
      relevance: 'Makes operational and strategic business decisions',
      preSelected: true,
      userJourney: 'Identifies needs → Evaluates solutions → Implements changes → Measures results',
      needsSolved: ['Operational efficiency', 'Cost optimization', 'Team productivity', 'Growth planning']
    },
    {
      role: 'Decision Maker',
      relevance: 'Has authority to approve purchases and changes',
      preSelected: true,
      userJourney: 'Reviews proposals → Evaluates costs → Assesses risks → Makes approval decisions',
      needsSolved: ['ROI justification', 'Risk assessment', 'Budget planning', 'Implementation timeline']
    },
    {
      role: 'End User',
      relevance: 'Daily user of the product or service',
      preSelected: false,
      userJourney: 'Learns system → Uses features → Provides feedback → Adapts workflows',
      needsSolved: ['Ease of use', 'Training resources', 'Feature adoption', 'Productivity improvement']
    }
  ]
}

// Generate basic attributes for personas
function generateBasicAttributes(role: string, industry: string) {
  const coreAttributes = [
    {
      id: 'name',
      name: 'Name',
      value: generateName(role),
      isCore: true,
      category: 'demographic',
      description: 'Representative name for this persona',
      selected: true
    },
    {
      id: 'age',
      name: 'Age Range',
      value: generateAgeRange(role, industry),
      isCore: true,
      category: 'demographic',
      description: 'Typical age range for this role',
      selected: true
    },
    {
      id: 'income',
      name: 'Income Level',
      value: generateIncomeLevel(role, industry),
      isCore: true,
      category: 'demographic',
      description: 'Approximate income level',
      selected: true
    },
    {
      id: 'experience',
      name: 'Experience Level',
      value: generateExperienceLevel(role),
      isCore: false,
      category: 'professional',
      description: 'Years of experience in their field',
      selected: true
    },
    {
      id: 'goals',
      name: 'Primary Goals',
      value: generateGoals(role, industry),
      isCore: false,
      category: 'behavioral',
      description: 'What they want to achieve',
      selected: true
    }
  ]
  
  return coreAttributes
}

function generateName(role: string): string {
  const names = {
    'Art Collector': 'Eleanor Richardson',
    'Gallery Director': 'Marcus Chen',
    'Emerging Artist': 'Sofia Martinez',
    'Art Critic': 'David Thompson',
    'Museum Curator': 'Dr. Sarah Williams',
    'Online Shopper': 'Jessica Parker',
    'Business Owner': 'Robert Johnson',
    'Software Developer': 'Alex Kumar',
    'Product Manager': 'Maria Rodriguez',
    'Healthcare Provider': 'Dr. Michael Brown',
    'Patient': 'Linda Davis',
    'Student': 'Tyler Anderson',
    'Educator': 'Jennifer Wilson',
    'Business Manager': 'James Mitchell',
    'Decision Maker': 'Patricia Garcia',
    'End User': 'Christopher Lee'
  }
  
  return names[role as keyof typeof names] || 'Jordan Smith'
}

function generateAgeRange(role: string, industry: string): string {
  const ageRanges = {
    'Art Collector': '45-65',
    'Gallery Director': '35-55',
    'Emerging Artist': '22-35',
    'Student': '18-25',
    'CTO': '40-60',
    'Healthcare Provider': '30-55',
    'Business Owner': '35-60'
  }
  
  return ageRanges[role as keyof typeof ageRanges] || '28-45'
}

function generateIncomeLevel(role: string, industry: string): string {
  const incomes = {
    'Art Collector': '$100K-500K+',
    'CTO': '$150K-300K+',
    'Healthcare Provider': '$80K-200K+',
    'Business Owner': '$75K-250K+',
    'Student': '$0-30K',
    'Emerging Artist': '$20K-50K'
  }
  
  return incomes[role as keyof typeof incomes] || '$40K-80K'
}

function generateExperienceLevel(role: string): string {
  const experiences = {
    'Gallery Director': '10+ years in arts management',
    'CTO': '15+ years in technology leadership',
    'Healthcare Provider': '5-15 years clinical experience',
    'Emerging Artist': '2-5 years professional practice',
    'Student': 'Entry level'
  }
  
  return experiences[role as keyof typeof experiences] || '3-8 years professional experience'
}

function generateGoals(role: string, industry: string): string {
  const goals = {
    'Art Collector': 'Build meaningful collection, support artists, investment returns',
    'Software Developer': 'Build reliable systems, learn new technologies, solve problems',
    'Online Shopper': 'Find quality products, get good value, convenient shopping',
    'Healthcare Provider': 'Improve patient outcomes, efficient workflows, professional growth',
    'Student': 'Academic success, skill development, career preparation'
  }
  
  return goals[role as keyof typeof goals] || 'Achieve professional objectives, improve efficiency, deliver results'
}