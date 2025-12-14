import { StateGraph, END } from '@langchain/langgraph'
import type { ConversationState, ResearchContext, AgentResponse } from './types'
import { IntentClassifierAgent } from './intent-classifier'
import { ContextGathererAgent } from './context-gatherer'
import { DeepResearchAgent } from './deep-research-agent'
import { PersonaIdentifierAgent } from './persona-identifier'
import { ResearchContextSchema, ConversationStateSchema } from './types'

export class ConversationOrchestrator {
  private intentClassifier: IntentClassifierAgent
  private contextGatherer: ContextGathererAgent
  private personaIdentifier: PersonaIdentifierAgent
  private deepResearchAgent: DeepResearchAgent | null = null
  private workflow: StateGraph<ConversationState>

  constructor(apiKey: string, tavilyApiKey?: string) {
    this.intentClassifier = new IntentClassifierAgent(apiKey)
    this.contextGatherer = new ContextGathererAgent(apiKey)
    this.personaIdentifier = new PersonaIdentifierAgent(apiKey)
    if (tavilyApiKey) {
      this.deepResearchAgent = new DeepResearchAgent(tavilyApiKey, apiKey)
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

      response = await this.contextGatherer.getNextQuestion(state.context, userInput)
      state.phase = 'context_gathering'
    } else if (state.phase === 'context_gathering') {
      // Continue gathering context
      response = await this.contextGatherer.getNextQuestion(state.context, userInput)
      
      if (response.isComplete) {
        state.phase = 'context_confirmation'
        
        // Identify personas for the research
        const personaResult = await this.personaIdentifier.identifyPersonas(state.context)
        
        response = {
          message: 'persona_selection',
          isComplete: true,
          personas: personaResult.personas
        }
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
}