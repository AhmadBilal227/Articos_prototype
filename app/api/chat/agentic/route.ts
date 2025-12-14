import { NextRequest, NextResponse } from 'next/server'
import { ConversationOrchestrator } from '@/lib/agents/orchestrator'
import { DeepResearchAgent } from '@/lib/agents/deep-research-agent'
import type { ConversationState } from '@/lib/agents/types'

export const runtime = 'nodejs' // Using Node.js runtime for better compatibility with LangChain

// Store conversation states in memory (in production, use Redis or similar)
const conversationStates = new Map<string, ConversationState>()

// Initialize research agent
const researchAgent = new DeepResearchAgent(
  process.env.TAVILY_API_KEY!,
  process.env.OPENAI_API_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const { message, sessionId, state } = await request.json()

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    // Initialize orchestrator with both API keys
    const orchestrator = new ConversationOrchestrator(
      process.env.OPENAI_API_KEY!,
      process.env.TAVILY_API_KEY!
    )

    // Get or create session state
    const currentState = state || conversationStates.get(sessionId || 'default')

    // Process the message
    const { response, state: newState } = await orchestrator.processMessage(
      message,
      currentState
    )

    // Store updated state
    if (sessionId) {
      conversationStates.set(sessionId, newState)
    }

    // Return response with state
    return NextResponse.json({
      response: response.message,
      suggestedQuestions: response.suggestedQuestions,
      isComplete: response.isComplete,
      state: newState,
      phase: newState.phase,
      personas: response.personas,
      context: {
        researchSubject: newState.context.researchSubject,
        targetAudience: newState.context.targetAudience,
        researchGoals: newState.context.researchGoals,
        isComplete: newState.context.isContextComplete
      }
    })
  } catch (error) {
    console.error('Agentic chat error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}