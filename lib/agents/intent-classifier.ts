import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { IntentClassification, ResearchContext } from './types'

const INTENT_CLASSIFIER_PROMPT = `You are an intent classifier for a UX research assistant called Articos.
Your job is to analyze user input and determine their intent.

Classify the intent as one of:
- research: User wants to conduct research (discovery, validation, testing)
- question: User is asking a specific question about research
- confirmation: User is confirming or agreeing with something
- clarification: User is providing clarification or additional context
- other: Anything else

Also extract any research context information mentioned:
- Research subject (what they're researching)
- Target audience (who they're researching for)
- Goals (what they want to achieve)
- Questions (specific things they want to know)

Respond in JSON format like this:
{
  "intent": "research",
  "confidence": 0.9,
  "extractedInfo": {
    "researchSubject": "mobile app onboarding",
    "targetAudience": "new users"
  }
}`

const IntentResponseSchema = z.object({
  intent: z.enum(['research', 'question', 'confirmation', 'clarification', 'other']),
  confidence: z.number().min(0).max(1),
  extractedInfo: z.object({
    researchSubject: z.string().optional(),
    targetAudience: z.string().optional(),
    researchGoals: z.array(z.string()).optional(),
    keyQuestions: z.array(z.string()).optional(),
    researchType: z.enum(['discovery', 'problem-validation', 'solution-validation', 'landing-page-url', 'landing-page-screenshot']).optional()
  }).optional()
})

export class IntentClassifierAgent {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.1, // Low temperature for consistent classification
    })
  }

  async classifyIntent(userInput: string, conversationHistory: string[] = []): Promise<IntentClassification> {
    try {
      const contextMessage = conversationHistory.length > 0 
        ? `\n\nRecent conversation:\n${conversationHistory.slice(-4).join('\n')}`
        : ''

      const response = await this.model.invoke([
        new SystemMessage(INTENT_CLASSIFIER_PROMPT),
        new HumanMessage(`Analyze this user input: "${userInput}"${contextMessage}`)
      ])

      const content = response.content.toString()
      
      // Extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      const validated = IntentResponseSchema.parse(parsed)

      return {
        intent: validated.intent,
        confidence: validated.confidence,
        extractedInfo: validated.extractedInfo
      }
    } catch (error) {
      console.error('Intent classification error:', error)
      // Fallback classification
      return {
        intent: 'other',
        confidence: 0.5
      }
    }
  }
}