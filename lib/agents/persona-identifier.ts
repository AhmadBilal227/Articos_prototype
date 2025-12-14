import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const PERSONA_IDENTIFIER_PROMPT = `You are a UX research expert specializing in identifying relevant user personas for research studies.

IMPORTANT: You are creating a GENERIC RESEARCH FRAMEWORK, not specific to any particular domain.
Focus on universal research methodologies that can be applied across different industries and use cases.

Based on the research context provided, identify 5-10 relevant persona CATEGORIES that would be valuable for ANY research study:

Examples of generic persona categories:
- Primary User/End User (direct users of the product)
- Decision Maker (those who decide to purchase/adopt)
- Influencer (those who influence the decision)
- Administrator/Manager (those who manage the system)
- Support Staff (those who help users)
- Stakeholder (business/organizational stakeholders)
- Technical Implementer (developers, IT staff)
- Content Creator (those who create content)
- Reviewer/Evaluator (those who assess the product)

For each persona:
1. Use generic role titles that apply across industries
2. Explain their general research value
3. Ensure methodological diversity
4. Focus on research framework, not specific domain

Output your response as a JSON object with:
{
  "personas": [
    {
      "role": "Generic role title",
      "relevance": "Why this persona type is valuable for research methodology",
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
Research Type: ${context.researchType || 'General'}
Domain Context: ${context.domainContext || 'General platform/product research'}
Research Goals: ${context.researchGoals.join(', ') || 'Understanding user needs'}

Remember: Create GENERIC persona categories for a research framework, NOT domain-specific roles.
    `.trim()

    const prompt = `Based on this research context, identify relevant GENERIC persona categories for the research framework:

${contextSummary}

Identify 5-10 universal persona types that would be valuable for ANY research methodology. These should be role categories that exist across all industries and domains. Pre-select the 3-4 most critical ones for comprehensive research.`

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
    // Generic research framework personas that apply to ANY domain
    const basePersonas = [
      { 
        role: 'Primary User', 
        relevance: 'Direct users who interact with the product/service regularly', 
        preSelected: true 
      },
      { 
        role: 'Decision Maker', 
        relevance: 'Those who decide whether to adopt or purchase', 
        preSelected: true 
      },
      { 
        role: 'Influencer/Advisor', 
        relevance: 'People who influence decisions and provide recommendations', 
        preSelected: true 
      },
      { 
        role: 'Administrator', 
        relevance: 'Those who manage, configure, or oversee the system', 
        preSelected: false 
      },
      { 
        role: 'Support Provider', 
        relevance: 'People who help users or maintain the service', 
        preSelected: false 
      },
      { 
        role: 'Business Stakeholder', 
        relevance: 'Those with vested interest in business outcomes', 
        preSelected: true 
      },
      { 
        role: 'Technical Implementer', 
        relevance: 'Those who integrate or build on the platform', 
        preSelected: false 
      },
      { 
        role: 'Content Creator/Contributor', 
        relevance: 'Users who create or contribute content', 
        preSelected: false 
      }
    ]

    return { personas: basePersonas }
  }
}