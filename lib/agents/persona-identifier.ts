import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const PERSONA_IDENTIFIER_PROMPT = `You are a UX research expert specializing in identifying relevant user personas for research studies.

Based on the research context provided, identify 5-10 relevant persona roles that would be most impacted by or interested in the research subject.

For each persona:
1. Consider their relationship to the product/feature
2. Think about their goals and pain points
3. Ensure diversity in roles and perspectives
4. Focus on roles that would provide valuable insights

Output your response as a JSON object with:
{
  "personas": [
    {
      "role": "Role title",
      "relevance": "Why this persona is relevant to the research",
      "preSelected": true/false (select 3-4 most critical personas)
    }
  ]
}`

const PersonaSchema = z.object({
  role: z.string(),
  relevance: z.string(),
  preSelected: z.boolean()
})

const PersonaIdentificationSchema = z.object({
  personas: z.array(PersonaSchema).min(5).max(10)
})

export class PersonaIdentifierAgent {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
    })
  }

  async identifyPersonas(context: ResearchContext): Promise<{
    personas: Array<{
      role: string
      relevance: string
      preSelected: boolean
    }>
  }> {
    const contextSummary = `
Research Subject: ${context.researchSubject || 'Not specified'}
Target Audience: ${context.targetAudience || 'Not specified'}
Research Type: ${context.researchType || 'General'}
Goals: ${context.researchGoals.join(', ')}
Key Questions: ${context.keyQuestions.join(', ')}
    `.trim()

    const prompt = `Based on this research context, identify relevant user personas:

${contextSummary}

Identify 5-10 personas who would be most affected by or interested in this research topic. Pre-select the 3-4 most critical ones.`

    try {
      const response = await this.model.invoke([
        new SystemMessage(PERSONA_IDENTIFIER_PROMPT),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        const validated = PersonaIdentificationSchema.parse(parsed)
        return validated
      }
    } catch (error) {
      console.error('Persona identification error:', error)
    }

    // Fallback personas based on research type
    return this.getFallbackPersonas(context)
  }

  private getFallbackPersonas(context: ResearchContext) {
    const basePersonas = [
      { role: 'End User', relevance: 'Direct user of the product/feature', preSelected: true },
      { role: 'Product Manager', relevance: 'Responsible for product strategy and success', preSelected: true },
      { role: 'Developer', relevance: 'Implements and maintains the product', preSelected: true },
      { role: 'Designer', relevance: 'Creates the user experience', preSelected: false },
      { role: 'Business Stakeholder', relevance: 'Invested in business outcomes', preSelected: false },
    ]

    // Add context-specific personas
    if (context.researchType === 'landing-page-url' || context.researchType === 'landing-page-screenshot') {
      basePersonas.push(
        { role: 'Marketing Manager', relevance: 'Responsible for conversion and messaging', preSelected: true },
        { role: 'Content Strategist', relevance: 'Creates and optimizes content', preSelected: false }
      )
    }

    if (context.targetAudience?.toLowerCase().includes('business')) {
      basePersonas.push(
        { role: 'Sales Representative', relevance: 'Uses product for demonstrations', preSelected: false },
        { role: 'Customer Success Manager', relevance: 'Ensures customer satisfaction', preSelected: false }
      )
    }

    return { personas: basePersonas.slice(0, 8) }
  }
}