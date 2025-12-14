import { StateGraph, END } from '@langchain/langgraph'
import type { ConversationState, ResearchContext, AgentResponse } from './types'
import { IntentClassifierAgent } from './intent-classifier'
import { ContextGathererAgent } from './context-gatherer'
import { ComprehensiveContextGatherer } from './comprehensive-context-gatherer'
import { DeepResearchAgent } from './deep-research-agent'
import { PersonaIdentifierAgent } from './persona-identifier'
import { DynamicPersonaIdentifier } from './dynamic-persona-identifier'
import { WebsiteAnalyzer } from './website-analyzer'
import { ResearchContextSchema, ConversationStateSchema } from './types'
import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'

export class ConversationOrchestrator {
  private intentClassifier: IntentClassifierAgent
  private contextGatherer: ContextGathererAgent
  private comprehensiveGatherer: ComprehensiveContextGatherer
  private personaIdentifier: PersonaIdentifierAgent
  private dynamicPersonaIdentifier: DynamicPersonaIdentifier
  private deepResearchAgent: DeepResearchAgent | null = null
  private websiteAnalyzer: WebsiteAnalyzer | null = null
  private workflow: StateGraph<ConversationState>
  private openaiModel: ChatOpenAI

  constructor(apiKey: string, tavilyApiKey?: string) {
    this.intentClassifier = new IntentClassifierAgent(apiKey)
    this.contextGatherer = new ContextGathererAgent(apiKey)
    this.comprehensiveGatherer = new ComprehensiveContextGatherer(apiKey)
    this.personaIdentifier = new PersonaIdentifierAgent(apiKey)
    this.dynamicPersonaIdentifier = new DynamicPersonaIdentifier(apiKey)
    this.openaiModel = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
    })
    if (tavilyApiKey) {
      this.deepResearchAgent = new DeepResearchAgent(tavilyApiKey, apiKey)
      this.websiteAnalyzer = new WebsiteAnalyzer(tavilyApiKey, apiKey)
    }
    this.workflow = this.buildWorkflow()
  }

  private buildWorkflow(): StateGraph<ConversationState> {
    const workflow = new StateGraph<ConversationState>({
      channels: ConversationStateSchema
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

      // For landing page URL, skip questions and ask for URL directly
      if (state.context.researchType === 'landing-page-url') {
        response = {
          message: "Please share the URL you'd like me to analyze:",
          suggestedQuestions: ['articos.com', 'example.com', 'mywebsite.com'],
          isComplete: false
        }
        state.phase = 'awaiting_comprehensive_response'
      } else {
        // Use comprehensive gatherer for other use cases
        response = await this.comprehensiveGatherer.getAllQuestions(state.context, userInput)
        state.phase = 'awaiting_comprehensive_response'
      }
    } else if (state.phase === 'context_gathering' || state.phase === 'awaiting_comprehensive_response') {
      // User has responded to comprehensive questions
      // Extract all information from their response
      const extractedInfo = await this.extractContextFromResponse(userInput, state.context)
      state.context = ResearchContextSchema.parse({ 
        ...state.context, 
        ...extractedInfo
      })
      
      // Handle landing page analysis if URL provided or landing page use case
      let websiteInfo = null
      const needsWebAnalysis = state.context.researchType === 'landing-page-url' || 
                              state.context.researchType === 'landing-page-screenshot' ||
                              userInput.includes('http') || 
                              userInput.includes('.com') ||
                              userInput.includes('www.')
      
      if (needsWebAnalysis && this.websiteAnalyzer) {
        // Extract URL from user input
        const urlMatch = userInput.match(/https?:\/\/[^\s]+|www\.[^\s]+|[^\s]+\.com[^\s]*/i)
        const url = urlMatch ? urlMatch[0] : state.context.researchSubject
        
        if (url) {
          // Analyze the website
          websiteInfo = await this.websiteAnalyzer.analyzeWebsite(url)
          state.context.websiteUrl = websiteInfo.url
          state.context.websiteDescription = websiteInfo.description
          state.context.screenshotUrl = websiteInfo.screenshotUrl
          state.context.researchSubject = websiteInfo.url
          state.context.domainContext = websiteInfo.description
        }
      }
      
      // Always do preliminary research to understand the domain
      if (this.deepResearchAgent && state.context.researchSubject) {
        // Use website info if available, otherwise do domain research
        let domainResearch
        
        if (websiteInfo) {
          // Use website analysis as domain research
          domainResearch = {
            answer: websiteInfo.description,
            results: []
          }
        } else {
          // Conduct domain research
          domainResearch = await this.deepResearchAgent.executeSearch(
            `${state.context.researchSubject} platform features purpose target audience use cases`,
            { maxResults: 5, searchDepth: 'advanced' }
          )
        }
        
        // Store domain understanding
        state.context.domainContext = domainResearch.answer || 'General platform'
        
        // Use dynamic persona identifier with domain research
        const personaResult = await this.dynamicPersonaIdentifier.identifyPersonasFromResearch(
          state.context,
          domainResearch
        )
        
        response = {
          message: 'persona_selection',
          isComplete: true,
          personas: personaResult.personas
        }
        
        state.phase = 'context_confirmation'
      } else {
        // Fallback if no research agent
        const personaResult = await this.personaIdentifier.identifyPersonas(state.context)
        response = {
          message: 'persona_selection',
          isComplete: true,
          personas: personaResult.personas
        }
        state.phase = 'context_confirmation'
      }
    } else if (state.phase === 'context_confirmation') {
      // User confirmed, ready for research
      state.phase = 'research_ready'
      response = {
        message: "Great! I have all the information I need. Let's start your research.",
        isComplete: true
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

    // Add assistant response to history
    state.conversationHistory.push({
      role: 'assistant' as const,
      content: response.message
    })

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
    } else if (lower.includes('start with a url')) {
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
}