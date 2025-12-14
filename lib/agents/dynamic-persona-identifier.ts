import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const DYNAMIC_PERSONA_PROMPT = `You are a UX research expert who creates relevant personas based on actual domain research.

Your task:
1. Analyze the domain research provided
2. Identify WHO would actually interact with or be affected by this specific product/service
3. Generate personas that are SPECIFIC and RELEVANT to the discovered domain
4. Focus on real user types that would exist for THIS particular context

Guidelines:
- DO NOT use generic titles like "Primary User" or "Decision Maker"
- Create specific, relevant persona titles based on the domain
- Each persona should reflect actual users discovered in the research
- Consider the ecosystem around the product/service
- Think about direct users, indirect users, and stakeholders

For a UX research platform like Articos, relevant personas might be:
- UX Researchers (who conduct research)
- Product Managers (who commission research)
- Research Participants (who participate in studies)
- UX Designers (who use research insights)
- etc.

Output JSON with 5-10 relevant personas:
{
  "personas": [
    {
      "role": "Specific role title relevant to this domain",
      "relevance": "Why this specific persona matters for this product",
      "preSelected": true/false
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

export class DynamicPersonaIdentifier {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7, // Higher temp for more creative persona generation
    })
  }

  async identifyPersonasFromResearch(
    context: ResearchContext,
    domainResearch: { answer?: string; results?: any[] }
  ): Promise<{
    personas: Array<{
      role: string
      relevance: string
      preSelected: boolean
    }>
  }> {
    const domainInfo = `
Domain Research Summary:
${domainResearch.answer || 'No summary available'}

Research Context:
- Subject: ${context.researchSubject}
- Type: ${context.researchType}
- Goals: ${context.researchGoals.join(', ')}
- Target Audience: ${context.targetAudience || 'To be determined'}

Additional Context:
${context.domainContext || 'None'}
    `.trim()

    const prompt = `Based on this domain research, identify 5-10 SPECIFIC personas that are actually relevant to ${context.researchSubject}:

${domainInfo}

Generate personas that reflect the ACTUAL ecosystem and users of this specific domain. Be specific, not generic.`

    try {
      const response = await this.model.invoke([
        new SystemMessage(DYNAMIC_PERSONA_PROMPT),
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
      console.error('Dynamic persona identification error:', error)
    }

    // Intelligent fallback based on research type
    return this.getIntelligentFallback(context, domainResearch)
  }

  private getIntelligentFallback(
    context: ResearchContext,
    domainResearch: { answer?: string }
  ) {
    // Parse domain info to create relevant personas
    const domainText = (domainResearch.answer || '').toLowerCase()
    const personas = []

    // More comprehensive platform detection
    if (domainText.includes('research') || domainText.includes('ux') || domainText.includes('user experience')) {
      personas.push(
        { role: 'UX Researcher', relevance: 'Conducts user research studies', preSelected: true },
        { role: 'Product Manager', relevance: 'Commissions and uses research insights', preSelected: true },
        { role: 'UX Designer', relevance: 'Applies research findings to designs', preSelected: true },
        { role: 'Research Participant', relevance: 'Participates in research studies', preSelected: false },
        { role: 'Research Operations Manager', relevance: 'Manages research processes', preSelected: false }
      )
    } else if (domainText.includes('e-commerce') || domainText.includes('shop')) {
      personas.push(
        { role: 'Online Shopper', relevance: 'Makes purchases on the platform', preSelected: true },
        { role: 'Merchant/Seller', relevance: 'Sells products through the platform', preSelected: true },
        { role: 'Store Manager', relevance: 'Manages online store operations', preSelected: true },
        { role: 'Customer Service Rep', relevance: 'Handles customer inquiries', preSelected: false },
        { role: 'Logistics Coordinator', relevance: 'Manages shipping and fulfillment', preSelected: false }
      )
    } else if (domainText.includes('education') || domainText.includes('learning')) {
      personas.push(
        { role: 'Student/Learner', relevance: 'Primary users seeking education', preSelected: true },
        { role: 'Instructor/Teacher', relevance: 'Creates and delivers content', preSelected: true },
        { role: 'Course Administrator', relevance: 'Manages educational programs', preSelected: true },
        { role: 'Parent/Guardian', relevance: 'Monitors student progress', preSelected: false },
        { role: 'IT Administrator', relevance: 'Maintains platform infrastructure', preSelected: false }
      )
    } else if (domainText.includes('health') || domainText.includes('medical') || domainText.includes('clinic')) {
      personas.push(
        { role: 'Patient/Healthcare Consumer', relevance: 'Seeks health services or information', preSelected: true },
        { role: 'Healthcare Provider', relevance: 'Doctors, nurses, therapists', preSelected: true },
        { role: 'Healthcare Administrator', relevance: 'Manages healthcare operations', preSelected: true },
        { role: 'Insurance Coordinator', relevance: 'Handles insurance and billing', preSelected: false },
        { role: 'Medical Staff', relevance: 'Support medical personnel', preSelected: false }
      )
    } else if (domainText.includes('finance') || domainText.includes('banking') || domainText.includes('investment')) {
      personas.push(
        { role: 'Individual Investor/Customer', relevance: 'Personal finance users', preSelected: true },
        { role: 'Financial Advisor', relevance: 'Provides financial guidance', preSelected: true },
        { role: 'Business Account Holder', relevance: 'Business banking users', preSelected: true },
        { role: 'Compliance Officer', relevance: 'Ensures regulatory compliance', preSelected: false },
        { role: 'Account Manager', relevance: 'Manages client relationships', preSelected: false }
      )
    } else if (domainText.includes('social') || domainText.includes('community') || domainText.includes('network')) {
      personas.push(
        { role: 'Content Creator', relevance: 'Creates and shares content', preSelected: true },
        { role: 'Community Member', relevance: 'Engages with community', preSelected: true },
        { role: 'Community Moderator', relevance: 'Manages community standards', preSelected: true },
        { role: 'Brand/Business Account', relevance: 'Business presence on platform', preSelected: false },
        { role: 'Casual Browser', relevance: 'Consumes content passively', preSelected: false }
      )
    } else {
      // Smart generic fallback based on common web patterns
      personas.push(
        { role: 'Primary User', relevance: 'Main users who interact regularly', preSelected: true },
        { role: 'Business Decision Maker', relevance: 'Evaluates and purchases solutions', preSelected: true },
        { role: 'Technical User', relevance: 'Handles technical aspects', preSelected: true },
        { role: 'Content Manager', relevance: 'Manages platform content', preSelected: false },
        { role: 'Support User', relevance: 'Provides help and assistance', preSelected: false }
      )
    }

    // Add competitor-specific personas if researching competitors
    if (context.researchSubject?.toLowerCase().includes('competitor')) {
      personas.push(
        { role: 'Competitive Analyst', relevance: 'Analyzes market positioning', preSelected: true },
        { role: 'Potential Switcher', relevance: 'Users considering alternatives', preSelected: true }
      )
    }

    return { personas: personas.slice(0, 10) }
  }
}