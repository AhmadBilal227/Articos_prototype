import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const PERSONA_GENERATOR_PROMPT = `You are an expert UX researcher who creates detailed, realistic user personas based on research context and domain understanding.

When generating personas, you must include ALL requested attributes provided in the selectedAttributes list.

CORE ATTRIBUTES (Always included when requested):
- name - A realistic fictional name appropriate to the demographic
- age - Specific age or age range (e.g., "28" or "25-34")
- income - Income bracket (e.g., "$50K-75K", "$100K+")
- story - A brief 2-3 sentence background story that brings the persona to life

CONTEXT-SPECIFIC ATTRIBUTES:
You will receive a list of specific attributes to include. These may be standard attributes like:
- demographics - Location, education level, occupation, family status
- personality - Key personality traits, characteristics, behavioral tendencies
- goals - What they want to achieve

Or context-specific attributes like:
- conversion_intent - How likely they are to convert (High/Medium/Low)
- trust_factors - What builds trust for them
- price_sensitivity - How price impacts their decisions
- technical_proficiency - Comfort with technology
- purchase_timeline - Urgency of their need

For each attribute in selectedAttributes, provide detailed, actionable information that helps understand how this persona would interact with the product/service.

Make personas realistic and grounded in actual user behavior. Each attribute should provide specific, actionable insights.`

// Schema for persona attributes
const PersonaAttributeSchema = z.object({
  // Core attributes - always included
  name: z.string().describe('Fictional but realistic name'),
  age: z.string().describe('Age or age range'),
  income: z.string().describe('Income bracket'),
  story: z.string().describe('Brief background story (2-3 sentences)'),
  
  // Default attributes - included by default
  demographics: z.string().optional().describe('Location, education, occupation, family status'),
  personality: z.string().optional().describe('Key traits and characteristics'),
  'day-in-life': z.string().optional().describe('Daily routines and activities'),
  goals: z.string().optional().describe('What they want to achieve'),
  needs: z.string().optional().describe('Requirements from the product'),
  pains: z.string().optional().describe('Frustrations and problems'),
  
  // Allow additional dynamic attributes
}).catchall(z.string())

const DetailedPersonaSchema = z.object({
  role: z.string().describe('The persona role/type'),
  attributes: PersonaAttributeSchema,
  contextAttributes: z.array(z.object({
    id: z.string(),
    name: z.string(),
    value: z.string()
  })).optional().describe('Additional context-specific attributes')
})

const PersonaGenerationResponseSchema = z.object({
  personas: z.array(DetailedPersonaSchema),
  suggestedAttributes: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    rationale: z.string()
  })).optional().describe('Suggested additional attributes based on the domain')
})

export class PersonaGeneratorAgent {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7, // Higher temperature for more creative persona generation
    })
  }

  async generateDetailedPersonas(
    selectedRoles: string[],
    context: ResearchContext,
    selectedAttributes: string[],
    domainResearch?: { answer?: string; results?: any[] }
  ): Promise<{
    personas: Array<{
      role: string
      attributes: Record<string, string>
      contextAttributes?: Array<{
        id: string
        name: string
        value: string
      }>
    }>
    suggestedAttributes?: Array<{
      id: string
      name: string
      description: string
      rationale: string
    }>
  }> {
    const domainInfo = domainResearch?.answer || context.domainContext || 'General product/service'
    
    // Build the list of attributes to include
    const coreAttributes = ['name', 'age', 'income', 'story']
    // Include all selected attributes (both default and context-specific)
    const attributesToInclude = [
      ...coreAttributes,
      ...selectedAttributes.filter(attr => !coreAttributes.includes(attr))
    ]

    const prompt = `Generate detailed personas for the following roles in the context of ${context.researchSubject}:

Roles to generate personas for:
${selectedRoles.map((role, i) => `${i + 1}. ${role}`).join('\n')}

Domain Context:
${domainInfo}

Research Goals:
${context.researchGoals.join(', ')}

Target Audience:
${context.targetAudience || 'To be determined through persona development'}

IMPORTANT: For each persona, you MUST include these attributes:
${attributesToInclude.map(attr => `- ${attr}`).join('\n')}

For context-specific attributes like conversion_intent, trust_factors, price_sensitivity, etc., provide specific values that reflect this persona's behavior and preferences.

Make each persona distinct, realistic, and grounded in the domain context. Ensure diversity in demographics and backgrounds while maintaining relevance to the research subject.

Output as JSON matching the required schema.`

    try {
      const response = await this.model.invoke([
        new SystemMessage(PERSONA_GENERATOR_PROMPT),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      console.log('Persona generation response:', content)
      
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        const validated = PersonaGenerationResponseSchema.parse(parsed)
        return validated
      }
    } catch (error) {
      console.error('Persona generation error:', error)
    }

    // Fallback generation
    return this.generateFallbackPersonas(selectedRoles, context, attributesToInclude)
  }

  private generateFallbackPersonas(
    roles: string[],
    context: ResearchContext,
    attributesToInclude: string[]
  ) {
    const personas = roles.map(role => {
      const baseAttributes: Record<string, string> = {}
      
      // Always include core attributes
      baseAttributes.name = this.generateName(role)
      baseAttributes.age = this.generateAge(role)
      baseAttributes.income = this.generateIncome(role)
      baseAttributes.story = this.generateStory(role, context)
      
      // Include selected default attributes
      if (attributesToInclude.includes('demographics')) {
        baseAttributes.demographics = this.generateDemographics(role)
      }
      if (attributesToInclude.includes('personality')) {
        baseAttributes.personality = this.generatePersonality(role)
      }
      if (attributesToInclude.includes('day-in-life')) {
        baseAttributes['day-in-life'] = this.generateDayInLife(role)
      }
      if (attributesToInclude.includes('goals')) {
        baseAttributes.goals = this.generateGoals(role, context)
      }
      if (attributesToInclude.includes('needs')) {
        baseAttributes.needs = this.generateNeeds(role, context)
      }
      if (attributesToInclude.includes('pains')) {
        baseAttributes.pains = this.generatePains(role)
      }
      
      return {
        role,
        attributes: baseAttributes
      }
    })
    
    // Suggest some generic additional attributes
    const suggestedAttributes = [
      {
        id: 'tech_comfort',
        name: 'Technology Comfort',
        description: 'Level of comfort with technology and digital tools',
        rationale: 'Helps understand adoption barriers and support needs'
      },
      {
        id: 'decision_process',
        name: 'Decision Process',
        description: 'How they make decisions about new tools/services',
        rationale: 'Informs marketing and onboarding strategies'
      }
    ]
    
    return { personas, suggestedAttributes }
  }

  // Helper methods for fallback generation
  private generateName(role: string): string {
    const names = {
      'UX Researcher': 'Sarah Chen',
      'Product Manager': 'Michael Rodriguez',
      'Designer': 'Emma Thompson',
      'Developer': 'Alex Kumar',
      'User': 'Jessica Davis',
      'Customer': 'Robert Johnson',
      'Manager': 'Linda Martinez',
      'Student': 'Tyler Williams',
      'Teacher': 'Dr. Patricia Brown',
      'Healthcare Provider': 'Dr. James Wilson'
    }
    return names[role] || 'Sam Anderson'
  }

  private generateAge(role: string): string {
    const ages = {
      'Student': '18-25',
      'Young Professional': '25-35',
      'Manager': '35-45',
      'Executive': '45-55',
      'Senior': '55+'
    }
    if (role.includes('Student')) return ages['Student']
    if (role.includes('Manager') || role.includes('Director')) return ages['Manager']
    return '28-42' // Default professional age range
  }

  private generateIncome(role: string): string {
    if (role.includes('Student')) return '$0-25K'
    if (role.includes('Junior') || role.includes('Entry')) return '$40K-60K'
    if (role.includes('Senior') || role.includes('Manager')) return '$80K-120K'
    if (role.includes('Director') || role.includes('Executive')) return '$150K+'
    return '$60K-90K' // Default middle income
  }

  private generateStory(role: string, context: ResearchContext): string {
    return `${this.generateName(role)} has been working as a ${role.toLowerCase()} for several years. ` +
      `They are actively involved in ${context.researchSubject || 'their field'} and constantly seek ways to improve their workflow. ` +
      `Their experience has given them deep insights into the challenges and opportunities in their domain.`
  }

  private generateDemographics(role: string): string {
    return 'San Francisco Bay Area, Bachelor\'s degree in relevant field, 5+ years experience, lives with partner'
  }

  private generatePersonality(role: string): string {
    return 'Detail-oriented, collaborative, tech-savvy, continuous learner, values efficiency and quality'
  }

  private generateDayInLife(role: string): string {
    return 'Starts day with email and planning, attends 2-3 meetings, focuses on deep work in afternoon, ' +
      'collaborates with team members, ends day with progress review and next-day planning'
  }

  private generateGoals(role: string, context: ResearchContext): string {
    return `Improve efficiency in ${context.researchSubject || 'daily work'}, deliver better outcomes, ` +
      'advance career, maintain work-life balance'
  }

  private generateNeeds(role: string, context: ResearchContext): string {
    return 'Intuitive tools that integrate with existing workflow, reliable performance, ' +
      'good documentation and support, collaboration features'
  }

  private generatePains(role: string): string {
    return 'Tool fragmentation requiring multiple platforms, time-consuming manual processes, ' +
      'lack of integration between tools, insufficient insights from current solutions'
  }
}