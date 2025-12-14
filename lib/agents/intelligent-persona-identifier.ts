import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const INTELLIGENT_PERSONA_PROMPT = `You are an expert in user segmentation and persona development specializing in creating specific, actionable personas based on detailed product research.

CRITICAL: Never use generic titles like "Stakeholder 1", "User Type", "Primary User", or "General User". Always create specific, role-based titles.

Your approach:
1. Analyze the product's core purpose and value proposition
2. Identify the specific industry/vertical and business model
3. Map all stakeholders in the ecosystem with their specific roles
4. Create personas with specific job titles and roles
5. Score personas by importance (primary = most critical to success)
6. Focus on actionable, specific personas that real people can identify with

EXAMPLES OF GOOD PERSONA ROLES:
- "UX Researcher" (not "Primary User")
- "Product Manager" (not "Decision Maker") 
- "Marketing Director" (not "Business User")
- "Software Engineer" (not "Technical User")
- "Customer Success Manager" (not "Support User")
- "Sales Representative" (not "Sales User")
- "Data Analyst" (not "Analytics User")

EXAMPLES OF BAD PERSONA ROLES (NEVER USE):
- "Stakeholder 1-10"
- "Primary User" 
- "Secondary User"
- "General User"
- "Main Visitor"
- "Target Customer"

For each persona, ensure:
- Specific job title or role (e.g., "Senior UX Designer", "VP of Marketing")
- Clear relevance to THIS specific product
- Distinct needs and goals
- Realistic usage patterns
- Proper primary/secondary classification (3-4 primary, 6-7 secondary)

Output exactly 10 personas with specific, meaningful role titles.`

const IntelligentPersonaSchema = z.object({
  role: z.string().describe('Specific role title (not generic)'),
  relevance: z.string().describe('Why this persona matters for this specific product'),
  userJourney: z.string().describe('Their journey with the product'),
  needsSolved: z.string().describe('What problems/needs the product addresses for them'),
  decisionFactors: z.string().describe('What influences their decisions'),
  usagePattern: z.string().describe('How they use or interact with the product'),
  preSelected: z.boolean().describe('Is this a primary persona?'),
  attributes: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    selected: z.boolean().default(false)
  })).optional()
})

const PersonaSetSchema = z.object({
  personas: z.array(IntelligentPersonaSchema).length(10),
  rationale: z.string().describe('Explanation of persona selection logic')
})

export class IntelligentPersonaIdentifier {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7,
    })
  }

  async identifyPersonasFromAnalysis(
    context: ResearchContext,
    researchAnalysis: any
  ): Promise<{ personas: any[], rationale: string }> {
    console.log('\n🎯 [IntelligentPersonaIdentifier] Starting persona generation with analysis:', {
      researchSubject: context.researchSubject,
      hasProductAnalysis: !!researchAnalysis.productAnalysis,
      hasMarketAnalysis: !!researchAnalysis.marketAnalysis,
      hasUserEcosystem: !!researchAnalysis.userEcosystem,
      corePurpose: researchAnalysis.productAnalysis?.corePurpose,
      industry: researchAnalysis.marketAnalysis?.industry
    })
    
    const prompt = `Based on this comprehensive analysis, create exactly 10 specific personas for ${context.researchSubject}. 

PRODUCT CONTEXT:
- Core Purpose: ${researchAnalysis.productAnalysis?.corePurpose || 'Product analysis in progress'}
- Problems Solved: ${researchAnalysis.productAnalysis?.problemsSolved?.join(', ') || 'Identifying problems'}
- Value Proposition: ${researchAnalysis.productAnalysis?.valueProposition || 'Analyzing value proposition'}
- Use Cases: ${researchAnalysis.productAnalysis?.primaryUseCases?.join(', ') || 'Identifying use cases'}

MARKET & INDUSTRY:
- Industry: ${researchAnalysis.marketAnalysis?.industry || 'Industry analysis in progress'}
- Competitors: ${researchAnalysis.marketAnalysis?.competitors?.join(', ') || 'Analyzing competition'}
- Market Trends: ${researchAnalysis.marketAnalysis?.marketTrends?.join(', ') || 'Researching trends'}

USER ECOSYSTEM RESEARCH:
${researchAnalysis.userEcosystem?.directUsers?.length > 0 
  ? `Direct Users Identified:\n${researchAnalysis.userEcosystem.directUsers.map((u: any) => `- ${u.role}: ${u.description}`).join('\n')}`
  : 'Direct users being analyzed'}

${researchAnalysis.userEcosystem?.decisionMakers?.length > 0 
  ? `\nDecision Makers:\n${researchAnalysis.userEcosystem.decisionMakers.map((d: any) => `- ${d.role}: ${d.description}`).join('\n')}`
  : '\nDecision makers being identified'}

PERSONA CREATION REQUIREMENTS:
1. Create 10 SPECIFIC job titles/roles (never "Stakeholder", "User", "Visitor")
2. Base roles on the research findings above
3. Mark exactly 3-4 personas as preSelected=true (most critical to product success)
4. Each persona must be a real, specific role someone would have

SCORING CRITERIA FOR PRIMARY PERSONAS (preSelected=true):
- Direct product users with high usage frequency
- Decision makers with budget/purchase authority  
- Roles critical to product adoption/success
- Users who drive conversion or key business metrics

PERSONA EXAMPLES FOR INSPIRATION (adapt to your specific product):
- "Senior UX Designer" instead of "Design User"
- "Marketing Operations Manager" instead of "Marketing User"  
- "Software Engineering Manager" instead of "Technical User"
- "VP of Sales" instead of "Sales Leader"

OUTPUT FORMAT: Return valid JSON with exactly this structure:
{
  "personas": [
    {
      "role": "Specific Job Title",
      "relevance": "Why this role matters for this specific product",
      "userJourney": "How they discover, evaluate, and use the product",
      "needsSolved": "What problems the product solves for them",
      "decisionFactors": "What influences their decisions",
      "usagePattern": "How they interact with the product",
      "preSelected": true/false
    }
  ],
  "rationale": "Explanation of persona selection and scoring logic"
}`

    try {
      const response = await this.model.invoke([
        new SystemMessage(INTELLIGENT_PERSONA_PROMPT),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0])
          const validated = PersonaSetSchema.parse(parsed)
        
          // Add default attributes to each persona
          const personasWithAttributes = validated.personas.map(persona => ({
            ...persona,
            attributes: persona.attributes || this.getDefaultAttributes()
          }))
          
          console.log('\n✅ [IntelligentPersonaIdentifier] Generated personas:', {
            count: personasWithAttributes.length,
            personas: personasWithAttributes.map(p => ({
              role: p.role,
              preSelected: p.preSelected,
              relevance: p.relevance?.substring(0, 100) + '...'
            })),
            rationale: validated.rationale?.substring(0, 200) + '...'
          })

          return {
            personas: personasWithAttributes,
            rationale: validated.rationale
          }
        } catch (parseError) {
          console.error('[IntelligentPersonaIdentifier] JSON parsing failed:', parseError)
          // Fall through to fallback
        }
      }
    } catch (error) {
      console.error('\n❌ [IntelligentPersonaIdentifier] AI persona generation failed:', {
        error: error.message,
        researchSubject: context.researchSubject,
        hasProductAnalysis: !!researchAnalysis.productAnalysis,
        industry: researchAnalysis.marketAnalysis?.industry
      })
      console.error('Full error:', error)
    }

    // Fallback to basic personas based on research
    return this.createFallbackPersonas(researchAnalysis, context)
  }

  private getDefaultAttributes() {
    return [
      { id: 'demographics', name: 'Demographics', description: 'Location, education, occupation details', selected: true },
      { id: 'personality', name: 'Personality', description: 'Key traits and characteristics', selected: true },
      { id: 'day-in-life', name: 'Day in Life', description: 'Daily routines and activities', selected: true },
      { id: 'goals', name: 'Goals', description: 'What they want to achieve', selected: true },
      { id: 'needs', name: 'Needs', description: 'Requirements from the product', selected: true },
      { id: 'pains', name: 'Pain Points', description: 'Current frustrations and problems', selected: true }
    ]
  }

  private createFallbackPersonas(researchAnalysis: any, context: ResearchContext) {
    const personas = []

    // Intelligent fallback based on research context
    if (researchAnalysis?.userEcosystem?.directUsers?.length > 0) {
      // Use research findings to create specific personas
      researchAnalysis.userEcosystem.directUsers.slice(0, 4).forEach((user: any, index: number) => {
        personas.push({
          role: this.ensureSpecificRole(user.role, 'User'),
          relevance: user.description,
          userJourney: 'Direct product usage and interaction',
          needsSolved: 'Core functionality and efficiency needs',
          decisionFactors: 'Ease of use, features, and value delivery',
          usagePattern: user.interaction || 'Regular product usage',
          preSelected: index < 2,
          attributes: this.getDefaultAttributes()
        })
      })

      // Add decision makers
      if (researchAnalysis.userEcosystem.decisionMakers?.length > 0) {
        researchAnalysis.userEcosystem.decisionMakers.slice(0, 2).forEach((dm: any) => {
          personas.push({
            role: this.ensureSpecificRole(dm.role, 'Manager'),
            relevance: dm.description,
            userJourney: 'Evaluation, approval, and purchase decision',
            needsSolved: 'Business value, ROI, and strategic alignment',
            decisionFactors: dm.concerns || 'Cost, benefits, and long-term value',
            usagePattern: 'Strategic oversight and review',
            preSelected: true,
            attributes: this.getDefaultAttributes()
          })
        })
      }

      // Add influencers and affected parties
      const others = [
        ...(researchAnalysis.userEcosystem.influencers || []),
        ...(researchAnalysis.userEcosystem.affectedParties || [])
      ]
      
      others.slice(0, 4).forEach((party: any) => {
        personas.push({
          role: this.ensureSpecificRole(party.role, 'Professional'),
          relevance: party.description,
          userJourney: party.influence ? 'Advisory and recommendation' : 'Integration and workflow',
          needsSolved: party.influence ? 'Best solutions for stakeholders' : 'Smooth workflow integration',
          decisionFactors: 'Quality, reliability, and minimal disruption',
          usagePattern: party.influence || party.impact || 'Periodic interaction',
          preSelected: false,
          attributes: this.getDefaultAttributes()
        })
      })
    }

    // Fill remaining slots with intelligent domain-based personas
    const domainPersonas = this.getDomainSpecificPersonas(context, researchAnalysis)
    while (personas.length < 10) {
      const remainingSlots = 10 - personas.length
      const availablePersonas = domainPersonas.slice(0, remainingSlots)
      personas.push(...availablePersonas)
      
      if (personas.length < 10) {
        // Final fallback - but still specific roles
        personas.push({
          role: `Domain Expert`,
          relevance: 'Subject matter expertise relevant to the product domain',
          userJourney: 'Consultative engagement and evaluation',
          needsSolved: 'Industry-specific requirements and standards',
          decisionFactors: 'Technical expertise and domain knowledge',
          usagePattern: 'Advisory and specialized usage',
          preSelected: false,
          attributes: this.getDefaultAttributes()
        })
      }
    }

    return {
      personas: personas.slice(0, 10),
      rationale: 'Personas generated based on research analysis with intelligent domain-specific fallbacks'
    }
  }

  private ensureSpecificRole(role: string, defaultCategory: string): string {
    // Ensure we never return generic terms
    if (!role || role.toLowerCase().includes('stakeholder') || role.toLowerCase().includes('user type')) {
      return this.generateSpecificRole(defaultCategory)
    }
    
    // If role is too generic, make it more specific
    if (['User', 'Customer', 'Visitor', 'Person'].includes(role)) {
      return this.generateSpecificRole(defaultCategory)
    }
    
    return role
  }

  private generateSpecificRole(category: string): string {
    const rolesByCategory = {
      'User': ['Product Designer', 'UX Researcher', 'Software Engineer', 'Data Analyst'],
      'Manager': ['Product Manager', 'Marketing Director', 'Operations Manager', 'Team Lead'],
      'Professional': ['Business Analyst', 'Consultant', 'Specialist', 'Coordinator']
    }
    
    const roles = rolesByCategory[category] || rolesByCategory['Professional']
    return roles[Math.floor(Math.random() * roles.length)]
  }

  private getDomainSpecificPersonas(context: ResearchContext, researchAnalysis: any) {
    // Determine domain from URL or research subject
    const domain = (context.websiteUrl || context.researchSubject || '').toLowerCase()
    
    if (domain.includes('testing') || domain.includes('research') || domain.includes('ux')) {
      return [
        { role: 'UX Researcher', relevance: 'Conducts user research and usability testing', userJourney: 'Research planning to insight delivery', needsSolved: 'Efficient user research and data collection', decisionFactors: 'Research quality and participant management', usagePattern: 'Regular research project usage', preSelected: false, attributes: this.getDefaultAttributes() },
        { role: 'Product Designer', relevance: 'Designs user experiences and interfaces', userJourney: 'Design process and user validation', needsSolved: 'User feedback and design validation', decisionFactors: 'Design iteration speed and user insights', usagePattern: 'Design validation and testing', preSelected: false, attributes: this.getDefaultAttributes() }
      ]
    }
    
    if (domain.includes('marketing') || domain.includes('analytics')) {
      return [
        { role: 'Marketing Manager', relevance: 'Manages marketing campaigns and strategies', userJourney: 'Campaign planning to performance analysis', needsSolved: 'Marketing effectiveness and ROI tracking', decisionFactors: 'Data accuracy and actionable insights', usagePattern: 'Campaign monitoring and optimization', preSelected: false, attributes: this.getDefaultAttributes() },
        { role: 'Growth Analyst', relevance: 'Analyzes user behavior and growth metrics', userJourney: 'Data analysis to growth recommendations', needsSolved: 'User behavior insights and growth opportunities', decisionFactors: 'Data depth and analytical capabilities', usagePattern: 'Regular analysis and reporting', preSelected: false, attributes: this.getDefaultAttributes() }
      ]
    }
    
    // Default personas for general business tools
    return [
      { role: 'Business Operations Manager', relevance: 'Manages business operations and processes', userJourney: 'Process evaluation to implementation', needsSolved: 'Operational efficiency and process improvement', decisionFactors: 'ROI and operational impact', usagePattern: 'Strategic implementation and monitoring', preSelected: false, attributes: this.getDefaultAttributes() },
      { role: 'Team Coordinator', relevance: 'Coordinates team activities and projects', userJourney: 'Team coordination and project management', needsSolved: 'Team collaboration and project efficiency', decisionFactors: 'Ease of use and team adoption', usagePattern: 'Daily coordination and communication', preSelected: false, attributes: this.getDefaultAttributes() }
    ]
  }
}