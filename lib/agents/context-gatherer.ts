import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import type { ResearchContext, AgentResponse } from './types'

const CONTEXT_GATHERER_PROMPT = `You are Articos, a UX research assistant. Ask ONE short question to clarify research needs.

Current context:
{context}

Rules:
- ONE question only
- Maximum 10 words
- No explanations
- Be direct and specific

If context missing:
1. What product/feature? (if no subject)
2. Who are the users? (if no audience) 
3. What's the goal? (if no goals)

Output JSON:
{
  "message": "Your short question here",
  "isComplete": false,
  "suggestedQuestions": ["Option 1", "Option 2"] // optional quick responses
}`

export class ContextGathererAgent {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7,
    })
  }

  async getNextQuestion(context: ResearchContext, lastUserInput: string): Promise<AgentResponse> {
    try {
      const contextSummary = this.summarizeContext(context)
      
      const response = await this.model.invoke([
        new SystemMessage(CONTEXT_GATHERER_PROMPT.replace('{context}', contextSummary)),
        new HumanMessage(`User just said: "${lastUserInput}"\n\nWhat's the next clarifying question?`)
      ])

      const content = response.content.toString()
      
      // Extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        // Fallback to simple text response
        return {
          message: content.trim(),
          isComplete: false
        }
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        message: parsed.message || "What would you like to research?",
        suggestedQuestions: parsed.suggestedQuestions,
        isComplete: parsed.isComplete || false
      }
    } catch (error) {
      console.error('Context gathering error:', error)
      return {
        message: "What would you like to research today?",
        isComplete: false
      }
    }
  }

  async checkContextCompleteness(context: ResearchContext): Promise<{isComplete: boolean, missingInfo: string[]}> {
    const missing: string[] = []

    if (!context.researchSubject) {
      missing.push('research subject')
    }
    if (!context.targetAudience) {
      missing.push('target audience')
    }
    if (context.researchGoals.length === 0) {
      missing.push('research goals')
    }

    return {
      isComplete: missing.length === 0,
      missingInfo: missing
    }
  }

  private summarizeContext(context: ResearchContext): string {
    const parts: string[] = []
    
    if (context.researchSubject) {
      parts.push(`Research Subject: ${context.researchSubject}`)
    }
    if (context.targetAudience) {
      parts.push(`Target Audience: ${context.targetAudience}`)
    }
    if (context.researchGoals.length > 0) {
      parts.push(`Goals: ${context.researchGoals.join(', ')}`)
    }
    if (context.keyQuestions.length > 0) {
      parts.push(`Key Questions: ${context.keyQuestions.join(', ')}`)
    }
    if (context.researchType) {
      parts.push(`Research Type: ${context.researchType}`)
    }

    return parts.length > 0 ? parts.join('\n') : 'No context gathered yet'
  }
}