import { StateGraph, END } from '@langchain/langgraph'
import type { ConversationState, ResearchContext, AgentResponse } from './types'
import { IntentClassifierAgent } from './intent-classifier'
import { ContextGathererAgent } from './context-gatherer'
import { ComprehensiveContextGatherer } from './comprehensive-context-gatherer'
import { SmartContextGatherer } from './smart-context-gatherer'
import { DeepResearchAgent } from './deep-research-agent'
import { PersonaIdentifierAgent } from './persona-identifier'
import { DynamicPersonaIdentifier } from './dynamic-persona-identifier'
import { PersonaGeneratorAgent } from './persona-generator'
import { WebsiteAnalyzer } from './website-analyzer'
import { ContextAttributeGenerator } from './context-attribute-generator'
import { ResearchContextSchema, ConversationStateSchema } from './types'
import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'

// Import new intelligent agents
import { EnhancedResearchOrchestrator } from './enhanced-research-orchestrator'
import { IntelligentPersonaIdentifier } from './intelligent-persona-identifier'
import { IntelligentAttributeGenerator } from './intelligent-attribute-generator'
import { TitleGenerator } from '../services/title-generator'

export class ConversationOrchestrator {
  private intentClassifier: IntentClassifierAgent
  private contextGatherer: ContextGathererAgent
  private comprehensiveGatherer: ComprehensiveContextGatherer
  private smartContextGatherer: SmartContextGatherer
  private personaIdentifier: PersonaIdentifierAgent
  private dynamicPersonaIdentifier: DynamicPersonaIdentifier
  private personaGenerator: PersonaGeneratorAgent
  private contextAttributeGenerator: ContextAttributeGenerator
  private deepResearchAgent: DeepResearchAgent | null = null
  private websiteAnalyzer: WebsiteAnalyzer | null = null
  private workflow: StateGraph<ConversationState>
  private openaiModel: ChatOpenAI
  private logger: any = null
  
  // New intelligent agents
  private enhancedResearchOrchestrator: EnhancedResearchOrchestrator | null = null
  private intelligentPersonaIdentifier: IntelligentPersonaIdentifier
  private intelligentAttributeGenerator: IntelligentAttributeGenerator
  private titleGenerator: TitleGenerator

  constructor(apiKey: string, tavilyApiKey?: string, logger?: any) {
    this.logger = logger
    this.intentClassifier = new IntentClassifierAgent(apiKey)
    this.contextGatherer = new ContextGathererAgent(apiKey)
    this.comprehensiveGatherer = new ComprehensiveContextGatherer(apiKey)
    this.smartContextGatherer = new SmartContextGatherer(apiKey)
    this.personaIdentifier = new PersonaIdentifierAgent(apiKey)
    this.dynamicPersonaIdentifier = new DynamicPersonaIdentifier(apiKey)
    this.personaGenerator = new PersonaGeneratorAgent(apiKey)
    this.contextAttributeGenerator = new ContextAttributeGenerator(apiKey)
    this.intelligentPersonaIdentifier = new IntelligentPersonaIdentifier(apiKey)
    this.intelligentAttributeGenerator = new IntelligentAttributeGenerator(apiKey)
    this.titleGenerator = new TitleGenerator(apiKey)
    
    this.openaiModel = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
    })
    
    if (tavilyApiKey) {
      this.deepResearchAgent = new DeepResearchAgent(tavilyApiKey, apiKey)
      this.websiteAnalyzer = new WebsiteAnalyzer(tavilyApiKey, apiKey)
      this.enhancedResearchOrchestrator = new EnhancedResearchOrchestrator(apiKey, tavilyApiKey)
    }
    
    this.workflow = this.buildWorkflow()
  }

  private buildWorkflow(): StateGraph<ConversationState> {
    const workflow = new StateGraph<ConversationState>({
      channels: {}
    })

    // Define nodes
    workflow.addNode('classify_intent', async (state) => {
      const classification = await this.intentClassifier.classifyIntent(
        state.lastUserInput,
        state.conversationHistory.map(h => `${h.role}: ${h.content}`)
      )

      // Update context with extracted info
      if (classification.extractedInfo) {
        const updatedContext = {
          ...state.context,
          ...classification.extractedInfo
        }
        
        return {
          ...state,
          context: ResearchContextSchema.parse(updatedContext),
          phase: 'context_gathering' as const
        }
      }

      return {
        ...state,
        phase: 'context_gathering' as const
      }
    })

    workflow.addNode('gather_context', async (state) => {
      const response = await this.contextGatherer.getNextQuestion(
        state.context,
        state.lastUserInput
      )

      // Check if context is complete
      const completeness = await this.contextGatherer.checkContextCompleteness(state.context)

      if (completeness.isComplete || response.isComplete) {
        return {
          ...state,
          phase: 'context_confirmation' as const,
          context: {
            ...state.context,
            isContextComplete: true,
            missingInfo: []
          }
        }
      }

      return {
        ...state,
        context: {
          ...state.context,
          missingInfo: completeness.missingInfo
        }
      }
    })

    workflow.addNode('confirm_context', async (state) => {
      return {
        ...state,
        phase: 'research_ready' as const
      }
    })

    // Define edges
    workflow.addEdge('classify_intent', 'gather_context')
    workflow.addEdge('gather_context', 'confirm_context')
    workflow.addEdge('confirm_context', END)

    // Set entry point
    workflow.setEntryPoint('classify_intent')

    return workflow
  }

  private async addAttributesToPersonas(
    personas: Array<{role: string, relevance?: string, preSelected?: boolean}>,
    context: ResearchContext,
    domainInfo?: string,
    researchAnalysis?: any
  ) {
    if (!personas || !Array.isArray(personas)) {
      console.error('[Orchestrator] Invalid personas input:', personas)
      return []
    }
    
    // Generate context-specific attributes
    let contextAttributes
    
    // Use intelligent attribute generator if we have research analysis
    if (researchAnalysis && this.intelligentAttributeGenerator) {
      try {
        contextAttributes = await this.intelligentAttributeGenerator.generateIntelligentAttributes(
          context,
          researchAnalysis,
          personas
        )
      } catch (error) {
        console.error('[Orchestrator] Intelligent attribute generation failed:', error)
        // Fallback to context attribute generator
        contextAttributes = await this.contextAttributeGenerator.generateContextAttributes(
          context,
          domainInfo
        )
      }
    } else {
      // Use standard context attribute generator
      contextAttributes = await this.contextAttributeGenerator.generateContextAttributes(
        context,
        domainInfo
      )
    }
    
    // Add both core attributes and context-specific attributes to each persona
    return personas.map(persona => ({
      ...persona,
      attributes: [
        // Core attributes (always included, not toggleable)
        { id: 'name', name: 'Name', selected: true, isCore: true },
        { id: 'age', name: 'Age', selected: true, isCore: true },
        { id: 'income', name: 'Income', selected: true, isCore: true },
        { id: 'story', name: 'Story', selected: true, isCore: true },
        // Context-specific attributes
        ...contextAttributes.attributes.map(attr => ({
          id: attr.id,
          name: attr.name,
          description: attr.description,
          selected: attr.selected,
          category: attr.category,
          importance: attr.importance,
          rationale: attr.rationale,
          exampleValues: attr.exampleValues
        }))
      ]
    }))
  }
  
  // Background method for enhanced persona generation (non-blocking)
  private async generateEnhancedPersonasAsync(
    state: ConversationState,
    websiteInfo: any,
    isImageUrl: boolean,
    userInput: string
  ) {
    try {
      // This runs in background - we don't wait for it
      let domainResearch
      
      if (isImageUrl) {
        // Quick research for image URLs
        domainResearch = await this.deepResearchAgent.executeSearch(
          `landing page conversion optimization target audience`,
          { maxResults: 5, searchDepth: 'advanced' }
        )
      } else if (!websiteInfo) {
        // Quick domain research if no website info
        domainResearch = await this.deepResearchAgent.executeSearch(
          `${state.context.researchSubject} target audience`,
          { maxResults: 5, searchDepth: 'advanced' }
        )
      }
      
      // Generate enhanced personas with research
      if (domainResearch) {
        const enhancedResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
          state.context,
          domainResearch,
          userInput
        )
        
        // Store for future use (could emit event or update cache)
        console.log('[Orchestrator] Enhanced personas ready:', enhancedResult.personas?.length)
      }
    } catch (error) {
      console.error('[Orchestrator] Background persona generation failed:', error)
    }
  }
  
  private generateScreenshotUrl(url: string): string {
    try {
      const cleanUrl = url.startsWith('http') ? url : `https://${url}`
      // Use our optimized screenshot API endpoint
      return `/api/screenshot?url=${encodeURIComponent(cleanUrl)}`
    } catch {
      return ''
    }
  }

  private generateContextAwareFallback(context: any, websiteInfo?: any) {
    // Analyze context to determine industry and appropriate analysis
    const researchSubject = context.researchSubject || context.websiteUrl || ''
    const domainContext = context.domainContext || ''
    const websiteUrl = context.websiteUrl || ''
    
    // Determine industry from multiple sources
    let industry = 'Business'
    let businessType = 'General Business'
    let competitors: string[] = []
    let directUsers: any[] = []
    let decisionMakers: any[] = []
    let problemsSolved: string[] = []
    let valueProposition = ''
    let primaryUseCases: string[] = []
    
    // Analyze URL for industry clues
    const urlLower = websiteUrl.toLowerCase()
    const subjectLower = researchSubject.toLowerCase()
    const contextLower = domainContext.toLowerCase()
    const allText = `${urlLower} ${subjectLower} ${contextLower}`.toLowerCase()
    
    if (allText.includes('art') || allText.includes('gallery') || allText.includes('museum') || allText.includes('creative')) {
      industry = 'Arts & Culture'
      businessType = 'Art Gallery/Museum'
      competitors = ['Saatchi Art', 'Artsy', 'Christie\'s Online', 'Gagosian Gallery']
      problemsSolved = ['Art discovery', 'Collection management', 'Artist promotion', 'Cultural engagement']
      valueProposition = 'Connect artists, collectors, and art enthusiasts in meaningful cultural experiences'
      primaryUseCases = ['Art exhibitions', 'Collection showcasing', 'Artist portfolios', 'Cultural education']
      directUsers = [
        { role: 'Art Collector', description: 'Discovers, evaluates, and purchases artwork for personal or investment purposes' },
        { role: 'Gallery Director', description: 'Curates exhibitions and manages gallery operations and artist relationships' },
        { role: 'Museum Curator', description: 'Develops educational programs and manages institutional art collections' }
      ]
      decisionMakers = [
        { role: 'Gallery Owner', description: 'Makes strategic decisions about exhibitions, acquisitions, and business direction' }
      ]
    } else if (allText.includes('shop') || allText.includes('store') || allText.includes('ecommerce') || allText.includes('product') || allText.includes('buy')) {
      industry = 'E-commerce & Retail'
      businessType = 'Online Retail'
      competitors = ['Amazon', 'Shopify stores', 'WooCommerce', 'BigCommerce']
      problemsSolved = ['Product discovery', 'Secure transactions', 'Inventory management', 'Customer experience']
      valueProposition = 'Provide convenient, secure, and enjoyable online shopping experiences'
      primaryUseCases = ['Product browsing', 'Online purchasing', 'Customer service', 'Order fulfillment']
      directUsers = [
        { role: 'Online Shopper', description: 'Browses and purchases products online for personal or household needs' },
        { role: 'Business Buyer', description: 'Purchases products in bulk or for business operations' },
        { role: 'Gift Purchaser', description: 'Buys products as gifts for family, friends, or colleagues' }
      ]
      decisionMakers = [
        { role: 'E-commerce Manager', description: 'Oversees online store operations and customer experience strategy' }
      ]
    } else if (allText.includes('saas') || allText.includes('software') || allText.includes('app') || allText.includes('tech') || allText.includes('api')) {
      industry = 'Technology & Software'
      businessType = 'SaaS Platform'
      competitors = ['Salesforce', 'HubSpot', 'Atlassian', 'Microsoft 365']
      problemsSolved = ['Business automation', 'Productivity improvement', 'Data management', 'Team collaboration']
      valueProposition = 'Streamline business processes and enhance productivity through innovative software solutions'
      primaryUseCases = ['Business process automation', 'Team collaboration', 'Data analytics', 'Customer management']
      directUsers = [
        { role: 'Software Developer', description: 'Integrates and implements technical solutions for business needs' },
        { role: 'Product Manager', description: 'Defines product requirements and manages feature development' },
        { role: 'Business User', description: 'Uses software tools to accomplish daily work tasks and objectives' }
      ]
      decisionMakers = [
        { role: 'CTO', description: 'Makes strategic technology decisions and oversees technical implementation' }
      ]
    } else if (allText.includes('health') || allText.includes('medical') || allText.includes('hospital') || allText.includes('patient')) {
      industry = 'Healthcare & Medical'
      businessType = 'Healthcare Services'
      competitors = ['Epic Systems', 'Cerner', 'Teladoc', 'Healthcare.gov']
      problemsSolved = ['Patient care optimization', 'Medical record management', 'Healthcare access', 'Treatment coordination']
      valueProposition = 'Improve patient outcomes and healthcare delivery through innovative medical solutions'
      primaryUseCases = ['Patient management', 'Medical consultations', 'Health monitoring', 'Treatment planning']
      directUsers = [
        { role: 'Healthcare Provider', description: 'Delivers medical care and manages patient relationships' },
        { role: 'Patient', description: 'Receives medical care and manages personal health information' },
        { role: 'Medical Administrator', description: 'Manages healthcare operations and patient data systems' }
      ]
      decisionMakers = [
        { role: 'Medical Director', description: 'Makes strategic healthcare delivery and technology decisions' }
      ]
    } else if (allText.includes('edu') || allText.includes('school') || allText.includes('university') || allText.includes('learn') || allText.includes('course')) {
      industry = 'Education & Learning'
      businessType = 'Educational Institution'
      competitors = ['Canvas', 'Blackboard', 'Google Classroom', 'Coursera']
      problemsSolved = ['Educational delivery', 'Student engagement', 'Learning assessment', 'Knowledge management']
      valueProposition = 'Enhance learning experiences and educational outcomes through innovative teaching tools'
      primaryUseCases = ['Online learning', 'Course management', 'Student assessment', 'Educational content delivery']
      directUsers = [
        { role: 'Student', description: 'Accesses educational content and completes learning activities' },
        { role: 'Educator', description: 'Creates and delivers educational content to students' },
        { role: 'Academic Administrator', description: 'Manages educational programs and institutional operations' }
      ]
      decisionMakers = [
        { role: 'Academic Director', description: 'Makes strategic educational program and technology decisions' }
      ]
    } else {
      // Default to contextual business analysis instead of hardcoded marketing
      industry = 'Professional Services'
      businessType = 'Business Services'
      competitors = ['Industry competitors', 'Service providers', 'Digital platforms']
      problemsSolved = ['Business efficiency', 'Customer satisfaction', 'Operational optimization']
      valueProposition = 'Deliver professional services that drive business success and customer satisfaction'
      primaryUseCases = ['Service delivery', 'Customer engagement', 'Business operations', 'Performance optimization']
      directUsers = [
        { role: 'Business Professional', description: 'Uses services to accomplish business objectives and improve operations' },
        { role: 'Service User', description: 'Accesses and utilizes provided services for specific needs' },
        { role: 'Administrator', description: 'Manages service operations and user relationships' }
      ]
      decisionMakers = [
        { role: 'Business Manager', description: 'Makes strategic service and operational decisions' }
      ]
    }
    
    // Use website info to enhance analysis if available
    if (websiteInfo) {
      if (websiteInfo.title && websiteInfo.title !== 'Untitled Page') {
        // Update core purpose with actual website title
        const title = websiteInfo.title
        if (title.length > 0) {
          // Keep the industry-specific purpose but incorporate the actual title
          valueProposition = `${title} - ${valueProposition}`
        }
      }
      
      if (websiteInfo.description && websiteInfo.description.length > 20) {
        // Use actual website description to enhance value proposition
        valueProposition = websiteInfo.description
      }
      
      if (websiteInfo.industry && websiteInfo.industry !== 'General Business') {
        industry = websiteInfo.industry
      }
      
      if (websiteInfo.businessType && websiteInfo.businessType !== 'Business') {
        businessType = websiteInfo.businessType
      }
    }

    return {
      productAnalysis: {
        corePurpose: researchSubject || businessType,
        problemsSolved,
        valueProposition,
        primaryUseCases
      },
      marketAnalysis: {
        industry,
        competitors,
        marketTrends: [`${industry} innovation`, 'Digital transformation', 'User experience optimization']
      },
      userEcosystem: {
        directUsers,
        decisionMakers
      }
    }
  }

  async processMessage(
    userInput: string, 
    currentState?: ConversationState
  ): Promise<{response: AgentResponse, state: ConversationState}> {
    // Initialize state if not provided
    const state = currentState || {
      phase: 'greeting' as const,
      context: ResearchContextSchema.parse({}),
      conversationHistory: [],
      lastUserInput: userInput,
      clarificationAttempts: 0
    }

    // Update state with new input
    state.lastUserInput = userInput
    state.conversationHistory.push({
      role: 'user' as const,
      content: userInput
    })

    // Process based on current phase
    let response: AgentResponse

    if (state.phase === 'greeting' || state.phase === 'intent_classification') {
      // Initial greeting or classification
      const classification = await this.intentClassifier.classifyIntent(userInput)
      
      // Extract initial context from message
      const extractedContext = this.extractInitialContext(userInput)
      
      if (classification.extractedInfo || Object.keys(extractedContext).length > 0) {
        state.context = ResearchContextSchema.parse({ 
          ...state.context, 
          ...extractedContext,
          ...classification.extractedInfo 
        })
      }

      // Use smart context gatherer for streamlined UX
      const clarificationResult = await this.smartContextGatherer.shouldProceedOrClarify(state.context, userInput)
      
      if (clarificationResult === 'PROCEED') {
        // Apply smart defaults and proceed directly to persona generation
        state.context = this.smartContextGatherer.generateSmartDefaults(state.context, userInput)
        
        // Log smart decision
        if (this.logger) {
          this.logger.logDebugInfo('smart_context', 'Proceeding with smart defaults', {
            input: userInput,
            appliedDefaults: state.context
          })
        }
        
        // Set phase and immediately continue to persona generation logic
        state.phase = 'context_confirmation'
        // Fall through to continue the flow - don't return here, continue execution
      } else {
        // Ask single clarification question
        response = {
          message: clarificationResult,
          suggestedQuestions: [],
          isComplete: false
        }
        state.phase = 'awaiting_comprehensive_response'
        return { response, state }
      }
    } else if (state.phase === 'context_gathering' || state.phase === 'awaiting_comprehensive_response') {
      // Check if this is a persona refinement request
      if (state.personaRefinementRequest) {
        // User is refining personas while they're displayed
        const refinementContext = `User wants to refine personas. Current context: ${JSON.stringify(state.context)}. Refinement request: ${state.personaRefinementRequest}`
        
        // Re-run persona identification with the refinement context
        if (this.deepResearchAgent && state.context.researchSubject) {
          const domainResearch = await this.deepResearchAgent.executeSearch(
            `${state.context.researchSubject} ${state.personaRefinementRequest} target audience user roles`,
            { maxResults: 5, searchDepth: 'advanced' }
          )
          
          // Use intelligent persona identifier for refinements too
          let personaResult
          if (this.intelligentPersonaIdentifier) {
            try {
              // Create basic analysis for refinement context
              const refinementAnalysis = {
                productAnalysis: {
                  corePurpose: state.context.researchSubject || 'Product analysis',
                  problemsSolved: ['User needs analysis'],
                  valueProposition: 'Understanding user requirements',
                  primaryUseCases: ['User research', 'Audience analysis']
                },
                marketAnalysis: {
                  industry: 'General business',
                  competitors: [],
                  marketTrends: []
                },
                userEcosystem: {
                  directUsers: [],
                  decisionMakers: []
                }
              }
              
              personaResult = await this.intelligentPersonaIdentifier.identifyPersonasFromAnalysis(
                state.context,
                refinementAnalysis
              )
            } catch (error) {
              console.error('[Orchestrator] Intelligent refinement failed, using dynamic fallback:', error)
              personaResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
                state.context,
                domainResearch,
                state.personaRefinementRequest || userInput
              )
            }
          } else {
            personaResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
              state.context,
              domainResearch,
              state.personaRefinementRequest || userInput
            )
          }
          
          console.log('[Orchestrator] Generated personas:', {
            count: personaResult.personas?.length,
            personas: personaResult.personas
          })
          
          response = {
            message: 'persona_selection',
            isComplete: false,
            personas: await this.addAttributesToPersonas(personaResult.personas, state.context, domainResearch?.answer)
          }
          
          return { response, state }
        }
      }
      
      // User has responded to clarification questions
      // Extract all information from their response
      const extractedInfo = await this.extractContextFromResponse(userInput, state.context)
      state.context = ResearchContextSchema.parse({ 
        ...state.context, 
        ...extractedInfo
      })
      
      // Check if we can proceed or need more clarification using smart context gatherer
      const clarificationResult = await this.smartContextGatherer.shouldProceedOrClarify(state.context, userInput)
      
      if (clarificationResult !== 'PROCEED') {
        // Still need clarification, ask one more focused question
        response = {
          message: clarificationResult,
          suggestedQuestions: [],
          isComplete: false
        }
        return { response, state }
      }
      
      // Apply smart defaults and proceed
      state.context = this.smartContextGatherer.generateSmartDefaults(state.context, userInput)
      
      if (this.logger) {
        this.logger.logDebugInfo('smart_context_followup', 'Proceeding after clarification', {
          input: userInput,
          finalContext: state.context
        })
      }
      
      // Handle landing page analysis if URL provided or landing page use case
      let websiteInfo = null
      
      // Check if this is an image URL or base64 data
      const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']
      const isImageUrl = imageExtensions.some(ext => userInput.toLowerCase().includes(ext)) ||
                         userInput.toLowerCase().includes('imgur') ||
                         userInput.toLowerCase().includes('cloudinary') ||
                         userInput.toLowerCase().includes('unsplash') ||
                         userInput.startsWith('data:image/')
      
      const needsWebAnalysis = state.context.researchType === 'landing-page-url' || 
                              state.context.researchType === 'landing-page-screenshot' ||
                              (userInput.includes('http') || 
                               userInput.includes('.com') ||
                               userInput.includes('www.')) && !isImageUrl
      
      if (isImageUrl) {
        // Handle screenshot/image URL or base64 data
        let imageUrl = userInput
        if (!userInput.startsWith('data:image/')) {
          const imageUrlMatch = userInput.match(/https?:\/\/[^\s]+/i)
          imageUrl = imageUrlMatch ? imageUrlMatch[0] : userInput
        }
        
        // Set up context for screenshot analysis
        state.context.screenshotUrl = imageUrl
        state.context.researchType = 'landing-page-screenshot'
        state.context.researchSubject = 'Landing Page Screenshot'
        state.context.domainContext = 'Analyzing landing page from provided screenshot'
        
        // Use web search to gather context about landing page best practices
        if (this.deepResearchAgent) {
          const researchQuery = 'landing page best practices conversion optimization user experience design'
          const research = await this.deepResearchAgent.search(researchQuery)
          state.context.domainContext += '\n\nBest practices context: ' + research.answer
        }
      } else if (needsWebAnalysis && this.websiteAnalyzer) {
        // Extract URL from user input
        const urlMatch = userInput.match(/https?:\/\/[^\s]+|www\.[^\s]+|[^\s]+\.com[^\s]*/i)
        const url = urlMatch ? urlMatch[0] : state.context.researchSubject
        
        if (url) {
          // Analyze the website with timeout for speed
          const websiteAnalysisPromise = this.websiteAnalyzer.analyzeWebsite(url)
          const timeoutPromise = new Promise((resolve) => 
            setTimeout(() => resolve({
              url: url,
              description: 'Analyzing website to understand its purpose, features, and target audience. This comprehensive analysis will help identify the most relevant user personas.',
              features: ['Website features being analyzed'],
              targetAudience: 'Target audience being identified',
              screenshotUrl: this.generateScreenshotUrl(url)
            }), 10000)  // 10 second timeout for quality analysis
          )
          
          websiteInfo = await Promise.race([websiteAnalysisPromise, timeoutPromise]) as any
          state.context.websiteUrl = websiteInfo.url
          state.context.websiteDescription = websiteInfo.description
          state.context.screenshotUrl = websiteInfo.screenshotUrl
          state.context.researchSubject = websiteInfo.url
          state.context.domainContext = websiteInfo.description
          
          // Preload the screenshot to warm up the cache
          if (websiteInfo.screenshotUrl) {
            fetch(websiteInfo.screenshotUrl, { priority: 'high' as any }).catch(() => {
              // Ignore errors, this is just for preloading
            })
          }
        }
      }
      
      // Quick persona generation for immediate response
      let quickPersonaResult = null
      let researchAnalysis = null
      
      // Log agent availability for debugging
      if (this.logger) {
        this.logger.logAgentAvailability({
          enhancedResearchOrchestrator: !!this.enhancedResearchOrchestrator,
          intelligentPersonaIdentifier: !!this.intelligentPersonaIdentifier,
          dynamicPersonaIdentifier: !!this.dynamicPersonaIdentifier,
          websiteAnalyzer: !!this.websiteAnalyzer,
          deepResearchAgent: !!this.deepResearchAgent
        })
      }
      
      // Determine available routes based on agents and conditions
      const availableRoutes = []
      let selectedRoute = ''
      let routeSelectionReason = ''
      
      const hasEnhancedResearch = this.enhancedResearchOrchestrator && (isImageUrl || needsWebAnalysis || state.context.researchSubject)
      const hasIntelligentPersonas = !!this.intelligentPersonaIdentifier
      const hasDynamicFallback = !!this.dynamicPersonaIdentifier
      
      if (hasEnhancedResearch) availableRoutes.push('enhanced_research')
      if (hasIntelligentPersonas) availableRoutes.push('intelligent_personas')
      if (hasDynamicFallback) availableRoutes.push('dynamic_fallback')
      availableRoutes.push('basic_fallback')
      
      // Conduct enhanced research if possible
      if (hasEnhancedResearch) {
        selectedRoute = 'enhanced_research'
        routeSelectionReason = 'Enhanced research orchestrator available with valid context'
        
        if (this.logger) {
          this.logger.logRouteSelection(selectedRoute, availableRoutes, routeSelectionReason, {
            hasOpenAI: true,
            hasTavily: !!this.enhancedResearchOrchestrator,
            websiteUrl: state.context.websiteUrl,
            researchSubject: state.context.researchSubject
          })
        }
        
        const routeStartTime = Date.now()
        if (this.logger) {
          this.logger.logRouteAttempt(selectedRoute, routeStartTime)
        }
        
        try {
          // Update context with website info if available
          if (websiteInfo && websiteInfo.success) {
            // Clean and validate the title to prevent HTML from being used
            const cleanTitle = websiteInfo.title && typeof websiteInfo.title === 'string' 
              ? websiteInfo.title.trim().substring(0, 200) // Limit length
              : null
            
            // Only use title if it's reasonable (not HTML, not too long)
            const isValidTitle = cleanTitle && 
              cleanTitle.length < 100 && 
              !cleanTitle.includes('<') && 
              !cleanTitle.includes('>')
            
            state.context.researchSubject = isValidTitle 
              ? cleanTitle 
              : (state.context.websiteUrl || 'Unknown product')
            state.context.domainContext = websiteInfo.description || ''
            
            console.log('[Orchestrator] Updated research context:', {
              originalTitle: websiteInfo.title?.substring(0, 50) + '...',
              cleanTitle,
              isValidTitle,
              finalResearchSubject: state.context.researchSubject
            })
          }
          
          // Conduct parallel research
          const { analysis, rawResearch } = await this.enhancedResearchOrchestrator.conductParallelResearch(state.context)
          researchAnalysis = analysis
          
          // Generate intelligent personas based on research
          if (this.intelligentPersonaIdentifier) {
            try {
              const personaResult = await this.intelligentPersonaIdentifier.identifyPersonasFromAnalysis(
                state.context,
                researchAnalysis
              )
              quickPersonaResult = {
                personas: personaResult.personas,
                rationale: personaResult.rationale
              }
              
              const routeDuration = Date.now() - routeStartTime
              if (this.logger) {
                this.logger.logRouteSuccess(selectedRoute, quickPersonaResult, routeDuration)
              }
              
              console.log('[Orchestrator] Intelligent personas generated:', {
                count: personaResult.personas.length,
                primaryPersonas: personaResult.personas.filter(p => p.preSelected).map(p => p.role)
              })
            } catch (error) {
              const routeDuration = Date.now() - routeStartTime
              if (this.logger) {
                this.logger.logRouteFailure(selectedRoute, error as Error, routeDuration, 'intelligent_fallback')
              }
              console.error('[Orchestrator] Intelligent persona generation failed, will use fallback:', error)
              // Don't set quickPersonaResult, let it fall through to create basic intelligent fallback
            }
          }
        } catch (error) {
          const routeDuration = Date.now() - routeStartTime
          if (this.logger) {
            this.logger.logRouteFailure(selectedRoute, error as Error, routeDuration, 'intelligent_fallback')
          }
          console.error('[Orchestrator] Enhanced research failed:', error)
        }
      }
      
      // If intelligent research failed or not available, create intelligent fallback
      if (!quickPersonaResult && this.intelligentPersonaIdentifier) {
        selectedRoute = 'intelligent_fallback'
        routeSelectionReason = 'Enhanced research failed or unavailable, using intelligent personas with context fallback'
        
        if (this.logger) {
          this.logger.logRouteSelection(selectedRoute, availableRoutes, routeSelectionReason, {
            hasOpenAI: true,
            hasTavily: !!this.enhancedResearchOrchestrator,
            websiteUrl: state.context.websiteUrl,
            researchSubject: state.context.researchSubject
          })
        }
        
        const routeStartTime = Date.now()
        if (this.logger) {
          this.logger.logRouteAttempt(selectedRoute, routeStartTime)
        }
        
        try {
          // Create context-aware research analysis for fallback
          const fallbackAnalysis = this.generateContextAwareFallback(state.context, websiteInfo)
          
          const personaResult = await this.intelligentPersonaIdentifier.identifyPersonasFromAnalysis(
            state.context,
            fallbackAnalysis
          )
          quickPersonaResult = {
            personas: personaResult.personas,
            rationale: personaResult.rationale
          }
          
          const routeDuration = Date.now() - routeStartTime
          if (this.logger) {
            this.logger.logRouteSuccess(selectedRoute, quickPersonaResult, routeDuration)
          }
          
          console.log('[Orchestrator] Generated intelligent fallback personas:', {
            count: personaResult.personas.length,
            primaryPersonas: personaResult.personas.filter(p => p.preSelected).map(p => p.role)
          })
        } catch (error) {
          const routeDuration = Date.now() - routeStartTime
          if (this.logger) {
            this.logger.logRouteFailure(selectedRoute, error as Error, routeDuration, 'dynamic_fallback')
          }
          console.error('[Orchestrator] Intelligent fallback also failed:', error)
          quickPersonaResult = null
        }
      }
      
      // Do intelligent research in parallel but don't wait for it
      let domainResearch = null
      let enhancedPersonaPromise = null
      
      if (this.deepResearchAgent && state.context.researchSubject) {
        if (websiteInfo) {
          // Use website info immediately
          domainResearch = {
            answer: websiteInfo.description,
            results: []
          }
          state.context.domainContext = domainResearch.answer || 'Landing page analysis'
        }
        
        // Start enhanced persona generation in background (non-blocking)
        enhancedPersonaPromise = this.generateEnhancedPersonasAsync(
          state,
          websiteInfo,
          isImageUrl,
          userInput
        )
      }
      
      // Use quick personas or generate final fallback
      let personaResult = quickPersonaResult
      
      // Only use the old dynamic identifier as absolute last resort
      if (!personaResult) {
        selectedRoute = 'dynamic_fallback'
        routeSelectionReason = 'All intelligent methods failed, using legacy dynamic persona identifier'
        
        if (this.logger) {
          this.logger.logRouteSelection(selectedRoute, availableRoutes, routeSelectionReason, {
            hasOpenAI: true,
            hasTavily: !!this.enhancedResearchOrchestrator,
            websiteUrl: state.context.websiteUrl,
            researchSubject: state.context.researchSubject
          })
        }
        
        const routeStartTime = Date.now()
        if (this.logger) {
          this.logger.logRouteAttempt(selectedRoute, routeStartTime)
        }
        
        try {
          console.warn('[Orchestrator] All intelligent methods failed, using legacy fallback')
          const legacyResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
            state.context,
            domainResearch || { answer: 'Landing page testing platform', results: [] }
          )
          
          // Wrap legacy result to match expected format
          personaResult = {
            personas: legacyResult.personas,
            rationale: 'Generated using legacy dynamic persona identifier as fallback'
          }
          
          const routeDuration = Date.now() - routeStartTime
          if (this.logger && personaResult) {
            this.logger.logRouteSuccess(selectedRoute, personaResult, routeDuration)
          }
        } catch (error) {
          const routeDuration = Date.now() - routeStartTime
          if (this.logger) {
            this.logger.logRouteFailure(selectedRoute, error as Error, routeDuration, 'basic_fallback')
          }
          console.error('[Orchestrator] Dynamic fallback also failed:', error)
          personaResult = null
        }
      }
      
      // Log final result
      if (this.logger) {
        const finalRoute = selectedRoute || 'unknown'
        this.logger.logDebugInfo('persona_generation_complete', 'Persona generation pipeline completed', {
          finalRoute,
          success: !!(personaResult?.personas?.length),
          personaCount: personaResult?.personas?.length || 0,
          routesTried: availableRoutes.filter(route => route <= finalRoute).length
        })
      }
      
      console.log('[Orchestrator] URL submission - Generated personas:', {
        hasResult: !!personaResult,
        hasPersonas: !!personaResult?.personas,
        count: personaResult?.personas?.length,
        personas: personaResult?.personas,
        finalRoute: selectedRoute
      })
      
      if (!personaResult || !personaResult.personas || personaResult.personas.length === 0) {
        console.error('[Orchestrator] No personas generated!')
        
        if (this.logger) {
          this.logger.logDebugInfo('persona_generation_failure', 'All persona generation routes failed', {
            availableRoutes,
            lastAttemptedRoute: selectedRoute,
            suggestions: ['Check API keys', 'Verify network connectivity', 'Review error logs']
          })
        }
        
        response = {
          message: 'Failed to generate personas. Please try again.',
          isComplete: false
        }
      } else {
        response = {
          message: 'persona_selection',
          isComplete: true,
          personas: await this.addAttributesToPersonas(personaResult.personas, state.context, domainResearch?.answer || websiteInfo?.description, researchAnalysis)
        }
      }
      
      state.phase = 'context_confirmation'
    } else if (state.phase === 'context_confirmation') {
      // Check if this is a persona refinement request first
      const lowerInput = userInput.toLowerCase()
      const jobTitles = ['developer', 'designer', 'engineer', 'manager', 'analyst', 
                         'consultant', 'founder', 'ceo', 'cto', 'architect', 
                         'researcher', 'scientist', 'marketer', 'executive']
      
      const refinementPhrases = ['what about', 'how about', 'include', 'forgot', 
                                 "don't forget", 'also need', 'should have', 
                                 'missing', 'what if', 'consider', 'add', 'also']
      
      const isPersonaRefinement = lowerInput.includes('persona') || 
                                  lowerInput.includes('audience') ||
                                  lowerInput.includes('user') ||
                                  lowerInput.includes('role') ||
                                  lowerInput.includes('add') ||
                                  lowerInput.includes('remove') ||
                                  lowerInput.includes('change') ||
                                  lowerInput.includes('also') ||
                                  jobTitles.some(title => lowerInput.includes(title)) ||
                                  refinementPhrases.some(phrase => lowerInput.includes(phrase))

      if (isPersonaRefinement) {
        // Process persona refinement
        state.personaRefinementRequest = userInput
        
        if (this.deepResearchAgent && state.context.researchSubject) {
          const domainResearch = await this.deepResearchAgent.executeSearch(
            `${state.context.researchSubject} ${userInput} target audience user roles`,
            { maxResults: 5, searchDepth: 'advanced' }
          )
          
          // Use intelligent persona identifier for context confirmation refinements
          let personaResult
          if (this.intelligentPersonaIdentifier) {
            try {
              const refinementAnalysis = {
                productAnalysis: {
                  corePurpose: state.context.researchSubject || 'Product analysis',
                  problemsSolved: ['User needs analysis'],
                  valueProposition: 'Understanding user requirements',
                  primaryUseCases: ['User research', 'Audience analysis']
                },
                marketAnalysis: {
                  industry: 'General business',
                  competitors: [],
                  marketTrends: []
                },
                userEcosystem: {
                  directUsers: [],
                  decisionMakers: []
                }
              }
              
              personaResult = await this.intelligentPersonaIdentifier.identifyPersonasFromAnalysis(
                state.context,
                refinementAnalysis
              )
            } catch (error) {
              console.error('[Orchestrator] Intelligent context refinement failed:', error)
              personaResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
                state.context,
                domainResearch,
                userInput
              )
            }
          } else {
            personaResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
              state.context,
              domainResearch,
              userInput
            )
          }
          
          response = {
            message: 'persona_selection',
            isComplete: false,
            personas: await this.addAttributesToPersonas(personaResult.personas, state.context, domainResearch?.answer)
          }
          
          // Stay in context_confirmation phase for further refinements
        } else {
          // Fallback if no research agent - use intelligent identifier
          let personaResult
          if (this.intelligentPersonaIdentifier) {
            try {
              const basicAnalysis = {
                productAnalysis: {
                  corePurpose: state.context.researchSubject || 'General product',
                  problemsSolved: ['User needs'],
                  valueProposition: 'Solving user problems',
                  primaryUseCases: ['General usage']
                },
                marketAnalysis: {
                  industry: 'General',
                  competitors: [],
                  marketTrends: []
                },
                userEcosystem: {
                  directUsers: [],
                  decisionMakers: []
                }
              }
              
              personaResult = await this.intelligentPersonaIdentifier.identifyPersonasFromAnalysis(
                state.context,
                basicAnalysis
              )
            } catch (error) {
              console.error('[Orchestrator] Final intelligent fallback failed:', error)
              personaResult = await this.personaIdentifier.identifyPersonas(state.context)
            }
          } else {
            personaResult = await this.personaIdentifier.identifyPersonas(state.context)
          }
          response = {
            message: 'persona_selection',
            isComplete: false,
            personas: await this.addAttributesToPersonas(personaResult.personas, state.context)
          }
        }
      } else {
        // If we're here due to smart context proceeding (no user confirmation), generate personas
        // If it's actual user confirmation, proceed to research ready
        if (state.phase === 'context_confirmation' && userInput && 
            !userInput.toLowerCase().includes('yes') && 
            !userInput.toLowerCase().includes('no') && 
            !userInput.toLowerCase().includes('confirm') &&
            !userInput.toLowerCase().includes('correct')) {
          // This is smart context proceeding - need to generate initial personas
          // Continue to the persona generation flow by NOT returning here
          // The persona generation logic follows this if-else chain
        } else {
          // User confirmed, ready for research
          state.phase = 'research_ready'
          response = {
            message: "Great! I have all the information I need. Let's start your research.",
            isComplete: true
          }
          return { response, state }
        }
      }
    } else if (state.phase === 'persona_refinement_possible') {
      // User is in a phase where they can refine personas or proceed
      // Check if this is a persona refinement request
      const lowerInput = userInput.toLowerCase()
      const jobTitles = ['developer', 'designer', 'engineer', 'manager', 'analyst', 
                         'consultant', 'founder', 'ceo', 'cto', 'architect', 
                         'researcher', 'scientist', 'marketer', 'executive']
      
      const refinementPhrases = ['what about', 'how about', 'include', 'forgot', 
                                 "don't forget", 'also need', 'should have', 
                                 'missing', 'what if', 'consider']
      
      const isPersonaRefinement = lowerInput.includes('persona') || 
                                  lowerInput.includes('audience') || 
                                  lowerInput.includes('user') ||
                                  lowerInput.includes('role') ||
                                  lowerInput.includes('add') ||
                                  lowerInput.includes('remove') ||
                                  lowerInput.includes('change') ||
                                  jobTitles.some(title => lowerInput.includes(title)) ||
                                  refinementPhrases.some(phrase => lowerInput.includes(phrase))
      
      if (isPersonaRefinement && state.personaRefinementRequest) {
        // Process persona refinement
        return this.processMessage(userInput, {
          ...state,
          phase: 'awaiting_comprehensive_response',
          personaRefinementRequest: userInput
        })
      } else {
        // Generate detailed personas before proceeding to research
        if (state.selectedPersonas && state.selectedPersonas.length > 0) {
          state.phase = 'persona_generation'
          
          // Get selected attributes from the personas stored in state
          // This should include both core attributes and selected context-specific attributes
          const selectedAttributes = state.selectedAttributes || [
            // Core attributes are always included
            'name', 'age', 'income', 'story',
            // Plus any context-specific attributes that were selected
            ...((state.personas || []).flatMap(p => 
              (p.attributes || [])
                .filter(attr => attr.selected && !attr.isCore)
                .map(attr => attr.id)
            ).filter((v, i, a) => a.indexOf(v) === i)) // unique values
          ]
          
          const detailedPersonas = await this.personaGenerator.generateDetailedPersonas(
            state.selectedPersonas,
            state.context,
            selectedAttributes,
            state.domainResearch
          )
          
          state.detailedPersonas = detailedPersonas
          state.phase = 'research_ready'
          
          response = {
            message: `I've generated detailed personas for your research:\n\n${this.formatDetailedPersonas(detailedPersonas)}\n\nNow let's begin the research process.`,
            isComplete: false,
            detailedPersonas: detailedPersonas
          }
        } else {
          // Proceed to research without personas
          state.phase = 'research_ready'
          return this.processMessage(userInput, state)
        }
      }
    } else if (state.phase === 'research_ready' || state.phase === 'deep_research') {
      // Conduct deep research
      if (this.deepResearchAgent && state.context.researchSubject) {
        state.phase = 'deep_research'
        
        try {
          const researchFindings = await this.deepResearchAgent.conductDeepResearch({
            subject: state.context.researchSubject,
            goals: state.context.researchGoals,
            questions: state.context.keyQuestions
          })
          
          state.researchFindings = researchFindings
          state.phase = 'presenting_findings'
          
          response = {
            message: this.formatResearchFindings(researchFindings),
            isComplete: true
          }
        } catch (error) {
          response = {
            message: "I encountered an error while conducting research. Let's try a different approach.",
            isComplete: false
          }
        }
      } else {
        response = {
          message: "I'm ready to help, but I need some research context first. What would you like to explore?",
          isComplete: false
        }
      }
    } else if (state.phase === 'presenting_findings') {
      // Already presented findings, handle follow-up questions
      response = await this.handleFollowUpQuestion(userInput, state)
    } else {
      // Default response
      response = {
        message: "I'm ready to help with your research. What would you like to explore?",
        isComplete: false
      }
    }

    // Execute persona generation if we fell through from smart context proceeding
    if (!response && state.phase === 'context_confirmation' && state.context.isContextComplete) {
      console.log('[Orchestrator] Executing persona generation after smart context proceeding')
      
      // Run the complete persona generation pipeline
      let personaResult = null
      let selectedRoute = 'basic_fallback'
      
      try {
        // Try intelligent persona generation first
        if (this.intelligentPersonaIdentifier) {
          selectedRoute = 'intelligent_personas'
          const basicAnalysis = {
            productAnalysis: {
              corePurpose: state.context.researchSubject || 'Landing page',
              problemsSolved: ['User experience optimization'],
              valueProposition: 'Improving user engagement',
              primaryUseCases: ['User research']
            },
            marketAnalysis: {
              industry: 'General',
              competitors: [],
              marketTrends: ['User experience']
            },
            userEcosystem: {
              directUsers: [],
              decisionMakers: []
            }
          }
          
          personaResult = await this.intelligentPersonaIdentifier.identifyPersonasFromAnalysis(
            state.context,
            basicAnalysis
          )
        } else if (this.dynamicPersonaIdentifier) {
          // Fallback to dynamic persona identifier
          selectedRoute = 'dynamic_fallback'
          personaResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
            state.context,
            { answer: 'Landing page research', results: [] }
          )
        } else {
          // Final fallback
          selectedRoute = 'basic_fallback'
          personaResult = await this.personaIdentifier.identifyPersonas(state.context)
        }
        
        if (personaResult && personaResult.personas && personaResult.personas.length > 0) {
          response = {
            message: 'persona_selection',
            isComplete: false,
            personas: await this.addAttributesToPersonas(personaResult.personas, state.context)
          }
          
          console.log('[Orchestrator] Successfully generated personas:', {
            count: personaResult.personas.length,
            route: selectedRoute
          })
        }
      } catch (error) {
        console.error('[Orchestrator] Persona generation failed:', error)
      }
    }

    // Add assistant response to history (with null safety)
    if (response && response.message) {
      state.conversationHistory.push({
        role: 'assistant' as const,
        content: response.message
      })
    } else {
      console.error('[Orchestrator] Response or message is undefined:', { response })
      // Ensure we always have a valid response
      response = {
        message: "I encountered an issue processing your request. Please try again.",
        isComplete: false
      }
      state.conversationHistory.push({
        role: 'assistant' as const,
        content: response.message
      })
    }

    return { response, state }
  }

  private generateConfirmationMessage(context: ResearchContext): string {
    const parts: string[] = ['Let me confirm what we\'ll research:']
    
    if (context.researchSubject) {
      parts.push(`\n• **Subject**: ${context.researchSubject}`)
    }
    if (context.targetAudience) {
      parts.push(`• **Target users**: ${context.targetAudience}`)
    }
    if (context.researchGoals.length > 0) {
      parts.push(`• **Goals**: ${context.researchGoals.join(', ')}`)
    }
    
    parts.push('\nIs this correct?')
    
    return parts.join('\n')
  }

  private formatDetailedPersonas(detailedPersonas: any): string {
    let formatted = ""
    
    detailedPersonas.personas.forEach((persona: any, index: number) => {
      formatted += `### ${index + 1}. ${persona.role}\n\n`
      
      // Format core attributes
      if (persona.attributes.name) {
        formatted += `**Name**: ${persona.attributes.name}\n`
      }
      if (persona.attributes.age) {
        formatted += `**Age**: ${persona.attributes.age}\n`
      }
      if (persona.attributes.income) {
        formatted += `**Income**: ${persona.attributes.income}\n`
      }
      if (persona.attributes.story) {
        formatted += `**Background**: ${persona.attributes.story}\n\n`
      }
      
      // Format other attributes
      if (persona.attributes.demographics) {
        formatted += `**Demographics**: ${persona.attributes.demographics}\n`
      }
      if (persona.attributes.personality) {
        formatted += `**Personality**: ${persona.attributes.personality}\n`
      }
      if (persona.attributes['day-in-life']) {
        formatted += `**Day in Life**: ${persona.attributes['day-in-life']}\n`
      }
      if (persona.attributes.goals) {
        formatted += `**Goals**: ${persona.attributes.goals}\n`
      }
      if (persona.attributes.needs) {
        formatted += `**Needs**: ${persona.attributes.needs}\n`
      }
      if (persona.attributes.pains) {
        formatted += `**Pain Points**: ${persona.attributes.pains}\n`
      }
      
      // Add any context-specific attributes
      if (persona.contextAttributes) {
        persona.contextAttributes.forEach((attr: any) => {
          formatted += `**${attr.name}**: ${attr.value}\n`
        })
      }
      
      formatted += "\n"
    })
    
    return formatted
  }

  private formatResearchFindings(findings: {
    summary: string
    keyFindings: string[]
    recommendations: string[]
    sources: Array<{ title: string; url: string }>
  }): string {
    const parts: string[] = [
      '## Research Findings\n',
      findings.summary,
      '\n### Key Insights\n'
    ]
    
    findings.keyFindings.forEach((finding, i) => {
      parts.push(`${i + 1}. ${finding}`)
    })
    
    parts.push('\n### Recommendations\n')
    findings.recommendations.forEach((rec, i) => {
      parts.push(`${i + 1}. ${rec}`)
    })
    
    if (findings.sources.length > 0) {
      parts.push('\n### Sources')
      findings.sources.forEach(source => {
        parts.push(`- [${source.title}](${source.url})`)
      })
    }
    
    return parts.join('\n')
  }
  
  private async handleFollowUpQuestion(question: string, state: ConversationState): Promise<AgentResponse> {
    // Handle follow-up questions about the research
    return {
      message: "That's a great follow-up question. Let me dig deeper into that aspect.",
      suggestedQuestions: [
        "Tell me more about the first finding",
        "How can we implement these recommendations?",
        "What are the potential risks?"
      ],
      isComplete: false
    }
  }

  // Extract context from initial message (for use case selections)
  extractInitialContext(message: string): Partial<ResearchContext> {
    const lower = message.toLowerCase()
    
    if (lower.includes('discovery research')) {
      return {
        researchType: 'discovery',
        researchGoals: ['Explore user needs and pain points']
      }
    } else if (lower.includes('problem validation')) {
      return {
        researchType: 'problem-validation',
        researchGoals: ['Validate if the problem is worth solving']
      }
    } else if (lower.includes('solution validation')) {
      return {
        researchType: 'solution-validation',
        researchGoals: ['Test proposed solution with users']
      }
    } else if (lower.includes('start with a url') || lower.includes('test a landing page')) {
      return {
        researchType: 'landing-page-url',
        researchGoals: ['Analyze landing page effectiveness']
      }
    } else if (lower.includes('upload a screenshot')) {
      return {
        researchType: 'landing-page-screenshot',
        researchGoals: ['Review landing page design']
      }
    }
    
    return {}
  }

  // Extract context from comprehensive user response
  private async extractContextFromResponse(response: string, existingContext: ResearchContext): Promise<Partial<ResearchContext>> {
    const prompt = `Extract research context from this user response:
"${response}"

Identify:
1. Research subject (product/feature/website)
2. Target audience/users
3. Research goals (what they want to learn)
4. Specific competitors mentioned
5. Key questions or hypotheses

Return as JSON:
{
  "researchSubject": "extracted subject",
  "targetAudience": "extracted audience",
  "researchGoals": ["goal1", "goal2"],
  "keyQuestions": ["question1", "question2"],
  "additionalContext": "any other relevant info"
}`

    try {
      const extractResponse = await this.openaiModel.invoke([
        new SystemMessage(prompt),
        new HumanMessage(response)
      ])
      
      const content = extractResponse.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        
        // Merge with existing context, filling in gaps
        return {
          researchSubject: parsed.researchSubject || existingContext.researchSubject,
          targetAudience: parsed.targetAudience || existingContext.targetAudience,
          researchGoals: [...(existingContext.researchGoals || []), ...(parsed.researchGoals || [])],
          keyQuestions: [...(existingContext.keyQuestions || []), ...(parsed.keyQuestions || [])]
        }
      }
    } catch (error) {
      console.error('Context extraction error:', error)
    }
    
    // Fallback: parse manually
    const lower = response.toLowerCase()
    const updates: Partial<ResearchContext> = {}
    
    // Try to extract subject if mentioned
    if (!existingContext.researchSubject) {
      if (lower.includes('articos')) {
        updates.researchSubject = 'Articos.com platform'
      } else if (response.match(/(?:researching|analyzing|studying)\s+(\S+)/i)) {
        updates.researchSubject = response.match(/(?:researching|analyzing|studying)\s+(\S+)/i)?.[1]
      }
    }
    
    // Fill in reasonable defaults if still missing
    if (!updates.targetAudience && !existingContext.targetAudience) {
      updates.targetAudience = 'General users' // Will be refined during research
    }
    
    return updates
  }

  // Title generation methods
  async generateStudyTitle(context: ResearchContext): Promise<string> {
    try {
      return await this.titleGenerator.generateTitle({
        researchSubject: context.researchSubject,
        researchGoals: context.researchGoals,
        websiteUrl: context.websiteUrl,
        researchType: context.researchType,
        currentUnderstanding: context.currentUnderstanding
      })
    } catch (error) {
      console.error('[Orchestrator] Title generation error:', error)
      return this.getFallbackTitle(context)
    }
  }

  private getFallbackTitle(context: ResearchContext): string {
    if (context.researchType === 'landing-page-url' || context.researchType === 'landing-page-screenshot') {
      if (context.websiteUrl) {
        const domain = context.websiteUrl.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
        return `Researching ${domain} landing page`
      }
      return 'Researching landing page optimization'
    }
    
    if (context.researchSubject) {
      return `Researching ${context.researchSubject}`
    }
    
    return 'User research study'
  }
}