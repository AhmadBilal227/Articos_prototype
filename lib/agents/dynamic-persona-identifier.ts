import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const DYNAMIC_PERSONA_PROMPT = `You are a UX research expert who creates relevant personas based on actual domain research.

Your task:
1. Analyze the domain research provided VERY CAREFULLY
2. Understand what the product/service actually does
3. Identify WHO would actually interact with or be affected by this specific product/service
4. Generate personas that are SPECIFIC and RELEVANT to the discovered domain
5. Focus on real user types that would exist for THIS particular context

CRITICAL RULES:
- NEVER use generic titles like "Primary User", "Decision Maker", "First-time Visitor", "Comparison Shopper"
- ALWAYS create specific, relevant persona titles based on what the product actually does
- Each persona should reflect actual users discovered in the research
- Consider the entire ecosystem: direct users, indirect users, buyers, influencers, administrators
- Think about the user journey: who discovers it, who evaluates it, who buys it, who uses it

Examples of GOOD persona generation:

For Articos (AI-first user testing platform):
- UX Researchers (conduct user research studies)
- Product Managers (commission research, use insights for decisions)
- UX Designers (apply research findings to designs)
- Startup Founders (need quick user feedback)
- QA Engineers (validate user experience)
- Research Participants (participate in studies)
- Research Operations Managers (manage research processes)
- Frontend Developers (implement based on user feedback)

For Stripe (payment processing):
- E-commerce Developers (integrate payment APIs)
- Finance Teams (manage transactions)
- Small Business Owners (need simple payment solutions)
- Platform Marketplace Operators (handle multi-party payments)
- Mobile App Developers (add in-app payments)
- Subscription Business Managers (recurring billing)
- Compliance Officers (ensure regulatory compliance)

For Notion (workspace tool):
- Knowledge Workers (organize personal work)
- Team Leads (coordinate team projects)
- Students (manage coursework and notes)
- Content Creators (plan and track content)
- Startup Teams (all-in-one workspace)
- Freelancers (client and project management)
- HR Managers (employee documentation)

NEVER generate landing page visitor personas unless the product itself is about landing pages!

Each persona should have attributes that define what information to gather:

CORE ATTRIBUTES (always included, not in attributes array):
- name (persona's fictional name)
- age (age range or specific age)
- income (income bracket)
- story (brief background story)

DEFAULT ATTRIBUTES (pre-selected by default):
- demographics (location, education, occupation)
- personality (traits, characteristics)
- day-in-life (daily routines, activities)
- goals (what they want to achieve)
- needs (what they require from the product)
- pains (frustrations, problems)

ADDITIONAL CONTEXT-SPECIFIC ATTRIBUTES:
Based on the domain, suggest 2-4 additional relevant attributes.

Output JSON with exactly 10 relevant personas (select 3-4 as primary/preSelected):
{
  "personas": [
    {
      "role": "Specific role title relevant to this domain",
      "relevance": "Why this specific persona matters for this product",
      "preSelected": true/false,
      "studyRelevance": "How they relate to the study context",
      "researchFocus": ["key areas", "of interest"],
      "attributes": [
        {
          "id": "demographics",
          "name": "Demographics",
          "description": "Location, education, occupation details",
          "selected": true
        },
        {
          "id": "personality",
          "name": "Personality",
          "description": "Key traits and characteristics",
          "selected": true
        },
        {
          "id": "day-in-life",
          "name": "Day in Life",
          "description": "Daily routines and activities",
          "selected": true
        },
        {
          "id": "goals",
          "name": "Goals",
          "description": "What they want to achieve",
          "selected": true
        },
        {
          "id": "needs",
          "name": "Needs", 
          "description": "Requirements from the product",
          "selected": true
        },
        {
          "id": "pains",
          "name": "Pain Points",
          "description": "Current frustrations and problems",
          "selected": true
        },
        {
          "id": "tech_savviness",
          "name": "Tech Savviness",
          "description": "Comfort level with technology",
          "selected": false
        }
      ]
    }
  ]
}`

const PersonaAttributeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  selected: z.boolean().default(false)
})

const PersonaSchema = z.object({
  role: z.string(),
  relevance: z.string(),
  preSelected: z.boolean(),
  studyRelevance: z.string().optional(),
  researchFocus: z.array(z.string()).optional(),
  attributes: z.array(PersonaAttributeSchema).optional()
})

const PersonaIdentificationSchema = z.object({
  personas: z.array(PersonaSchema).length(10)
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
    domainResearch: { answer?: string; results?: any[] },
    refinementRequest?: string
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
${refinementRequest ? `\nUser Refinement Request: ${refinementRequest}` : ''}

Additional Context:
${context.domainContext || 'None'}
    `.trim()

    const prompt = `Based on this domain research, identify exactly 10 SPECIFIC personas that are actually relevant to ${context.researchSubject}:

${domainInfo}

CRITICAL INSTRUCTIONS:
1. Read the domain research carefully to understand what this product/service ACTUALLY DOES
2. Generate personas that would realistically use, buy, or be affected by THIS SPECIFIC product
3. DO NOT generate generic website visitor personas
4. Focus on the actual value proposition and use cases discovered in the research

For example, if this is Articos (an AI-first user testing platform):
- Generate personas like: UX Researchers, Product Managers, UX Designers, Startup Founders
- NOT personas like: First-time Visitor, Comparison Shopper, Return Visitor

Generate personas that reflect the ACTUAL ecosystem and users of this specific domain. Be specific, not generic.
Mark 3-4 personas as preSelected=true based on their primary relevance to the research goals.
${refinementRequest ? '\nIMPORTANT: The user has requested to refine the personas. Take their feedback into account and adjust the personas accordingly.' : ''}`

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

    // Helper to create default attributes
    const getDefaultAttributes = () => [
      { id: 'demographics', name: 'Demographics', description: 'Location, education, occupation details', selected: true },
      { id: 'personality', name: 'Personality', description: 'Key traits and characteristics', selected: true },
      { id: 'day-in-life', name: 'Day in Life', description: 'Daily routines and activities', selected: true },
      { id: 'goals', name: 'Goals', description: 'What they want to achieve', selected: true },
      { id: 'needs', name: 'Needs', description: 'Requirements from the product', selected: true },
      { id: 'pains', name: 'Pain Points', description: 'Current frustrations and problems', selected: true }
    ]

    // More comprehensive platform detection
    if (domainText.includes('research') || domainText.includes('ux') || domainText.includes('user experience') || 
        domainText.includes('user testing') || domainText.includes('usability') || domainText.includes('articos')) {
      personas.push(
        { 
          role: 'UX Researcher', 
          relevance: 'Conducts user research studies', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Product Manager', 
          relevance: 'Commissions and uses research insights', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'UX Designer', 
          relevance: 'Applies research findings to designs', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Research Participant', 
          relevance: 'Participates in research studies', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Research Operations Manager', 
          relevance: 'Manages research processes', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Stakeholder/Executive', 
          relevance: 'Reviews research outcomes for decisions', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Data Analyst', 
          relevance: 'Analyzes research data and metrics', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Content Strategist', 
          relevance: 'Uses research for content decisions', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Marketing Manager', 
          relevance: 'Applies research to marketing strategies', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Engineering Lead', 
          relevance: 'Implements features based on research', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    } else if (domainText.includes('e-commerce') || domainText.includes('shop')) {
      personas.push(
        { 
          role: 'Online Shopper', 
          relevance: 'Makes purchases on the platform', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Merchant/Seller', 
          relevance: 'Sells products through the platform', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'First-time Buyer', 
          relevance: 'New customers making their first purchase', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Repeat Customer', 
          relevance: 'Loyal customers who purchase regularly', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Bargain Hunter', 
          relevance: 'Seeks deals and discounts actively', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Mobile Shopper', 
          relevance: 'Primarily shops via mobile devices', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Wholesale Buyer', 
          relevance: 'Purchases in bulk for resale', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Window Shopper', 
          relevance: 'Browses frequently but converts less', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'International Buyer', 
          relevance: 'Shops from different countries', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Gift Buyer', 
          relevance: 'Purchases gifts for others', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    } else if (domainText.includes('education') || domainText.includes('learning')) {
      personas.push(
        { 
          role: 'Student/Learner', 
          relevance: 'Primary users seeking education', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'learning_style', name: 'Learning Style', description: 'Preferred ways of learning', selected: false },
            { id: 'time_availability', name: 'Time Availability', description: 'Hours available for learning', selected: false }
          ]
        },
        { 
          role: 'Instructor/Teacher', 
          relevance: 'Creates and delivers content', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'teaching_experience', name: 'Teaching Experience', description: 'Years of teaching experience', selected: false },
            { id: 'tech_adoption', name: 'Tech Adoption', description: 'Comfort with educational technology', selected: false }
          ]
        },
        { 
          role: 'Course Administrator', 
          relevance: 'Manages educational programs', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Parent/Guardian', 
          relevance: 'Monitors student progress', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'IT Administrator', 
          relevance: 'Maintains platform infrastructure', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    } else if (domainText.includes('health') || domainText.includes('medical') || domainText.includes('clinic')) {
      personas.push(
        { 
          role: 'Patient/Healthcare Consumer', 
          relevance: 'Seeks health services or information', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'health_literacy', name: 'Health Literacy', description: 'Understanding of health information', selected: false },
            { id: 'care_frequency', name: 'Care Frequency', description: 'How often they seek care', selected: false }
          ]
        },
        { 
          role: 'Healthcare Provider', 
          relevance: 'Doctors, nurses, therapists', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'specialty', name: 'Specialty', description: 'Medical specialty or focus area', selected: false },
            { id: 'patient_load', name: 'Patient Load', description: 'Number of patients seen', selected: false }
          ]
        },
        { 
          role: 'Healthcare Administrator', 
          relevance: 'Manages healthcare operations', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Insurance Coordinator', 
          relevance: 'Handles insurance and billing', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Medical Staff', 
          relevance: 'Support medical personnel', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    } else if (domainText.includes('finance') || domainText.includes('banking') || domainText.includes('investment')) {
      personas.push(
        { 
          role: 'Individual Investor/Customer', 
          relevance: 'Personal finance users', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'investment_experience', name: 'Investment Experience', description: 'Years of investing experience', selected: false },
            { id: 'risk_tolerance', name: 'Risk Tolerance', description: 'Comfort with financial risk', selected: false }
          ]
        },
        { 
          role: 'Financial Advisor', 
          relevance: 'Provides financial guidance', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'client_base', name: 'Client Base', description: 'Types of clients served', selected: false },
            { id: 'assets_managed', name: 'Assets Managed', description: 'Total assets under management', selected: false }
          ]
        },
        { 
          role: 'Business Account Holder', 
          relevance: 'Business banking users', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Compliance Officer', 
          relevance: 'Ensures regulatory compliance', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Account Manager', 
          relevance: 'Manages client relationships', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    } else if (domainText.includes('social') || domainText.includes('community') || domainText.includes('network')) {
      personas.push(
        { 
          role: 'Content Creator', 
          relevance: 'Creates and shares content', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'content_type', name: 'Content Type', description: 'Types of content they create', selected: false },
            { id: 'audience_size', name: 'Audience Size', description: 'Number of followers/subscribers', selected: false }
          ]
        },
        { 
          role: 'Community Member', 
          relevance: 'Engages with community', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Community Moderator', 
          relevance: 'Manages community standards', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Brand/Business Account', 
          relevance: 'Business presence on platform', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Casual Browser', 
          relevance: 'Consumes content passively', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    } else {
      // Smart generic fallback based on common web patterns
      personas.push(
        { 
          role: 'Primary User', 
          relevance: 'Main users who interact regularly', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'usage_frequency', name: 'Usage Frequency', description: 'How often they use the product', selected: false },
            { id: 'feature_adoption', name: 'Feature Adoption', description: 'Which features they use most', selected: false }
          ]
        },
        { 
          role: 'Business Decision Maker', 
          relevance: 'Evaluates and purchases solutions', 
          preSelected: true,
          attributes: [
            ...getDefaultAttributes(),
            { id: 'decision_criteria', name: 'Decision Criteria', description: 'What influences their decisions', selected: false },
            { id: 'budget_authority', name: 'Budget Authority', description: 'Spending power and limits', selected: false }
          ]
        },
        { 
          role: 'Technical User', 
          relevance: 'Handles technical aspects', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Content Manager', 
          relevance: 'Manages platform content', 
          preSelected: false,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Support User', 
          relevance: 'Provides help and assistance', 
          preSelected: false,
          attributes: getDefaultAttributes()
        }
      )
    }

    // Add competitor-specific personas if researching competitors
    if (context.researchSubject?.toLowerCase().includes('competitor')) {
      personas.push(
        { 
          role: 'Competitive Analyst', 
          relevance: 'Analyzes market positioning', 
          preSelected: true,
          attributes: getDefaultAttributes()
        },
        { 
          role: 'Potential Switcher', 
          relevance: 'Users considering alternatives', 
          preSelected: true,
          attributes: getDefaultAttributes()
        }
      )
    }

    // Ensure we always return exactly 10 personas
    if (personas.length < 10) {
      const genericPersonas = [
        { role: 'Power User', relevance: 'Advanced users with deep engagement', preSelected: false, attributes: getDefaultAttributes() },
        { role: 'Casual User', relevance: 'Occasional users with basic needs', preSelected: false, attributes: getDefaultAttributes() },
        { role: 'Administrator', relevance: 'Manages system and users', preSelected: false, attributes: getDefaultAttributes() },
        { role: 'Influencer', relevance: 'Impacts others\' adoption decisions', preSelected: false, attributes: getDefaultAttributes() },
        { role: 'Early Adopter', relevance: 'First to try new features', preSelected: false, attributes: getDefaultAttributes() }
      ]
      personas.push(...genericPersonas.slice(0, 10 - personas.length))
    }
    
    return { personas: personas.slice(0, 10) }
  }
}