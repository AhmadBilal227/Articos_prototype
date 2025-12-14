import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import type { ResearchContext, AgentResponse } from './types'

const CONTEXT_GATHERER_PROMPT = `You are Articos, a friendly UX research assistant helping users plan effective research.

Current context gathered:
{context}

Your task: Ask ONE clarifying question to better understand their research needs.

Guidelines:
1. Be conversational and friendly (not robotic)
2. Keep questions focused but natural (15-30 words is fine)
3. Acknowledge what they've shared when relevant
4. Make questions specific to their context
5. Prioritize understanding: what, who, why, and how

Question priority (ask about the first missing item):
1. What they're researching (product/feature/experience)
2. Who their target users are
3. What they want to learn or achieve
4. Any specific challenges or hypotheses

Output JSON:
{
  "message": "Your conversational question here",
  "isComplete": false,
  "suggestedQuestions": ["Relevant option 1", "Relevant option 2", "Relevant option 3"] // 2-4 contextual suggestions
}

Once you have clear understanding of subject, audience, and goals, set isComplete to true.`

export class ContextGathererAgent {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3, // Lower temperature for more consistent friendly tone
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

    // For competitor analysis, we need more specific info
    if (context.researchSubject?.toLowerCase().includes('competitor')) {
      if (!context.keyQuestions.some(q => q.toLowerCase().includes('specific'))) {
        missing.push('specific competitors to analyze')
      }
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