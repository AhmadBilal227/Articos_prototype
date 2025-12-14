import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const INTELLIGENT_PERSONA_PROMPT = `You are an expert in user segmentation and persona development specializing in creating specific, actionable personas based on detailed product research and real market data.

CRITICAL RULES:
1. ALWAYS use specific job titles or roles that real people have
2. Base personas on actual user demographics and market research
3. Consider company size distribution (solo → small → medium → enterprise)
4. Include both decision makers AND hands-on users
5. Match the actual user base proportions from research

INDUSTRY-SPECIFIC PATTERNS (2025 Data):

PAYMENT/FINTECH (e.g., Stripe):
- 71% small businesses, 87% e-commerce
- Key: Startup Founders, E-commerce Developers, Small Business Owners, Platform Marketplace Owners
- Include: CFO/Finance roles, DevOps Engineers, Mobile Developers

PRODUCTIVITY/COLLABORATION (e.g., Notion):
- Wide age range, 50% Fortune 500 + students
- Key: Students, Knowledge Workers, Product Managers, Content Creators
- Include: Team Leads, Startups, Creative Professionals

NO-CODE/WEBSITE BUILDERS (e.g., Webflow):
- Primary: Freelance designers
- Key: Freelance Web Designers, Digital Agencies, Marketing Managers
- Include: Small Business Owners, UX Designers

ENTERPRISE CRM (e.g., Salesforce):
- Mainly large enterprises (1000+ employees)
- Key: Sales Managers, Customer Success, IT Administrators
- Include: VPs, Business Analysts, Developers

DESIGN TOOLS (e.g., Figma):
- 65% under 35, design professionals
- Key: UI/UX Designers, Product Designers, Design Teams
- Include: Product Managers, Developers, Agencies

CRITICAL CONTEXT AWARENESS:
- For SMALL BUSINESS focused: Include solopreneurs, freelancers, small team owners
- For ENTERPRISE focused: Include executives, managers, administrators
- For DEVELOPER tools: Include hobbyists, open source contributors, not just enterprise
- For CREATIVE tools: Include individual creators, agencies, in-house teams

PERSONA REQUIREMENTS:
1. Create exactly 10 personas
2. 3-4 PRIMARY (highest value/frequency users)
3. 6-7 SECONDARY (important but less critical)
4. Match research proportions (e.g., if 71% small business, 7/10 should reflect this)

OUTPUT RULES:
- Use SPECIFIC titles: "Freelance Graphic Designer" ✅ not "Creative Professional" ❌
- Include company context: "Small Business Owner - Online Boutique" ✅
- Be precise: "Computer Science Student" ✅ not "Student User" ❌`

const IntelligentPersonaSchema = z.object({
  role: z.string().describe('Specific role title only (e.g. "VP of Sales", "Product Manager")'),
  description: z.string().describe('Context and company type (e.g. "Enterprise SaaS Company (2,000+ employees)")'),
  relevance: z.string().describe('Why this persona matters for this specific product'),
  summary: z.string().describe('Two-line summary: Line 1: What they do. Line 2: Their main goal with this product.'),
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
      modelName: 'gpt-5.2',
      temperature: 0.7,
      maxTokens: 1500, // Limit response size for speed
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
    
    const prompt = `Create exactly 10 specific personas for ${context.researchSubject} based on comprehensive market research and real user data. 

PRODUCT ANALYSIS:
- Core Purpose: ${researchAnalysis.productAnalysis?.corePurpose || 'Product analysis in progress'}
- Problems Solved: ${researchAnalysis.productAnalysis?.problemsSolved?.join(', ') || 'Identifying problems'}
- Value Proposition: ${researchAnalysis.productAnalysis?.valueProposition || 'Analyzing value proposition'}
- Use Cases: ${researchAnalysis.productAnalysis?.primaryUseCases?.join(', ') || 'Identifying use cases'}

MARKET CONTEXT:
- Industry: ${researchAnalysis.marketAnalysis?.industry || 'Industry analysis in progress'}
- Competitors: ${researchAnalysis.marketAnalysis?.competitors?.join(', ') || 'Analyzing competition'}
- Market Size/Focus: ${researchAnalysis.marketAnalysis?.marketSize || 'Analyzing market'}
- Trends: ${researchAnalysis.marketAnalysis?.marketTrends?.join(', ') || 'Researching trends'}

RESEARCH-BASED USER ECOSYSTEM:
${researchAnalysis.userEcosystem?.directUsers?.length > 0 
  ? `Direct Users:\n${researchAnalysis.userEcosystem.directUsers.map((u: any) => `- ${u.role}: ${u.description}`).join('\n')}`
  : 'Analyzing direct users'}

${researchAnalysis.userEcosystem?.decisionMakers?.length > 0 
  ? `\nDecision Makers:\n${researchAnalysis.userEcosystem.decisionMakers.map((d: any) => `- ${d.role}: ${d.description}`).join('\n')}`
  : 'Identifying decision makers'}

CRITICAL INSTRUCTIONS:
1. Keep responses CONCISE - one line for relevance, needsSolved, etc.
2. Study the product category to apply correct patterns
3. Match research proportions (e.g., 71% small businesses = 7/10 personas)
4. Use SPECIFIC titles: "Small Business Owner" not just "Business Owner"
5. Keep descriptions SHORT: company type + size only
6. Summary MUST be exactly 2 sentences - no more, no less
7. First sentence: What they do/their role
8. Second sentence: What they need from this product

PRIMARY PERSONA CRITERIA (mark 3-4 as preSelected=true):
- Highest usage frequency or largest user segment
- Budget authority for purchasing decisions
- Champions who drive adoption
- Power users who extract most value

REAL-WORLD EXAMPLES BY CATEGORY:
Payment: Role: "Startup Founder" | Description: "B2B SaaS (10-50 employees)"
Productivity: Role: "Product Manager" | Description: "Tech Startup (Series A, 20-80 employees)"
Design: Role: "Freelance UI Designer" | Description: "Solo contractor serving SMB clients"

OUTPUT: Return valid JSON with this exact structure:
{
  "personas": [
    {
      "role": "VP of Sales",
      "description": "Enterprise SaaS Company (2,000+ employees)",
      "relevance": "Owns revenue pipeline and needs sales visibility",
      "summary": "Leads sales teams and drives revenue growth in enterprise tech. Needs real-time pipeline visibility and accurate forecasting.",
      "userJourney": "Evaluation → Trial → Purchase → Daily use",
      "needsSolved": "Pipeline tracking, team performance, forecasting",
      "decisionFactors": "ROI, integrations, team adoption",
      "usagePattern": "Daily dashboards and reports",
      "preSelected": true
    }
  ],
  "rationale": "Data-driven explanation matching research findings"
}

IMPORTANT: 
- Role is ONLY the job title
- Description contains company context
- Summary is EXACTLY 2 sentences: what they do + their main goal`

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
      // Core attributes (always included, marked as isCore)
      { id: 'age', name: 'Age Range', description: 'Typical age bracket', selected: true, isCore: true },
      { id: 'income', name: 'Budget Authority', description: 'Spending power', selected: true, isCore: true },
      { id: 'name', name: 'Persona Name', description: 'Example name', selected: true, isCore: true },
      { id: 'story', name: 'User Story', description: 'Their main goal', selected: true, isCore: true },
      
      // Primary attributes (pre-selected)
      { id: 'demographics', name: 'Background', description: 'Location, education, company', selected: true, importance: 'high' },
      { id: 'personality', name: 'Work Style', description: 'How they approach work', selected: true },
      { id: 'day-in-life', name: 'Typical Day', description: 'Daily activities and tools', selected: true },
      { id: 'goals', name: 'Goals', description: 'What they want to achieve', selected: true, importance: 'high' },
      { id: 'needs', name: 'Must-Haves', description: 'Essential features they need', selected: true, importance: 'high' },
      { id: 'pains', name: 'Frustrations', description: 'Current problems they face', selected: true, importance: 'high' },
      
      // Secondary attributes (optional)
      { id: 'tech-stack', name: 'Current Tools', description: 'Software they use now', selected: false },
      { id: 'decision-process', name: 'How They Buy', description: 'Decision-making process', selected: false },
      { id: 'influences', name: 'Influencers', description: 'Who affects their choices', selected: false },
      { id: 'objections', name: 'Concerns', description: 'Common hesitations', selected: false },
      { id: 'quotes', name: 'In Their Words', description: 'How they talk about needs', selected: false },
      { id: 'metrics', name: 'Success Measures', description: 'How they track success', selected: false }
    ]
  }

  private splitRoleAndContext(fullRole: string): { roleTitle: string; context: string } {
    // Split role at common separators like -, –, or :
    const separators = [' - ', ' – ', ': ', ' — ', ', ']
    for (const sep of separators) {
      if (fullRole.includes(sep)) {
        const parts = fullRole.split(sep)
        return {
          roleTitle: parts[0].trim(),
          context: parts.slice(1).join(sep).trim()
        }
      }
    }
    
    // If no separator found, check if there are parentheses
    const parenMatch = fullRole.match(/^([^(]+)\s*\(([^)]+)\)/)
    if (parenMatch) {
      return {
        roleTitle: parenMatch[1].trim(),
        context: parenMatch[2].trim()
      }
    }
    
    // No context found, return the whole string as role
    return {
      roleTitle: fullRole,
      context: ''
    }
  }

  private createFallbackPersonas(researchAnalysis: any, context: ResearchContext) {
    const personas = []

    // Intelligent fallback based on research context
    if (researchAnalysis?.userEcosystem?.directUsers?.length > 0) {
      // Use research findings to create specific personas
      researchAnalysis.userEcosystem.directUsers.slice(0, 4).forEach((user: any, index: number) => {
        const { roleTitle, context } = this.splitRoleAndContext(user.role)
        personas.push({
          role: this.ensureSpecificRole(roleTitle, 'User'),
          description: context || user.description || 'Professional user',
          summary: `${user.role} responsible for daily operations. Needs efficient tools to streamline their workflow.`,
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
          const { roleTitle, context } = this.splitRoleAndContext(dm.role)
          personas.push({
            role: this.ensureSpecificRole(roleTitle, 'Manager'),
            description: context || dm.description || 'Enterprise decision maker',
            summary: `Evaluates and approves technology investments. Focuses on ROI and alignment with business goals.`,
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
        const { roleTitle, context } = this.splitRoleAndContext(party.role)
        personas.push({
          role: this.ensureSpecificRole(roleTitle, 'Professional'),
          description: context || party.description || 'Industry professional',
          summary: party.influence 
            ? `Advises on technology selection and best practices. Influences purchasing decisions through expertise.`
            : `Works with the product as part of their workflow. Needs seamless integration with existing tools.`,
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
          description: 'Industry-specific consultant',
          summary: `Provides specialized knowledge and best practices. Helps organizations implement industry standards.`,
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
        { 
          role: 'UX Researcher', 
          description: 'Enterprise software company', 
          summary: 'Plans and conducts user research studies. Needs tools to gather insights and validate decisions.',
          relevance: 'Conducts user research and usability testing', 
          userJourney: 'Research planning to insight delivery', 
          needsSolved: 'Efficient user research and data collection', 
          decisionFactors: 'Research quality and participant management', 
          usagePattern: 'Regular research project usage', 
          preSelected: false, 
          attributes: this.getDefaultAttributes() 
        },
        { 
          role: 'Product Designer', 
          description: 'Digital agency', 
          summary: 'Creates user interfaces and experiences. Requires feedback tools to validate design decisions.',
          relevance: 'Designs user experiences and interfaces', 
          userJourney: 'Design process and user validation', 
          needsSolved: 'User feedback and design validation', 
          decisionFactors: 'Design iteration speed and user insights', 
          usagePattern: 'Design validation and testing', 
          preSelected: false, 
          attributes: this.getDefaultAttributes() 
        }
      ]
    }
    
    if (domain.includes('marketing') || domain.includes('analytics')) {
      return [
        { 
          role: 'Marketing Manager', 
          description: 'B2B Tech Company (200-1000 employees)', 
          summary: 'Leads marketing campaigns and brand strategy. Needs tools to track performance and optimize ROI.',
          relevance: 'Manages marketing campaigns and strategies', 
          userJourney: 'Campaign planning to performance analysis', 
          needsSolved: 'Marketing effectiveness and ROI tracking', 
          decisionFactors: 'Data accuracy and actionable insights', 
          usagePattern: 'Campaign monitoring and optimization', 
          preSelected: false, 
          attributes: this.getDefaultAttributes() 
        },
        { 
          role: 'Growth Analyst', 
          description: 'E-commerce startup', 
          summary: 'Analyzes user data to drive growth. Requires insights to identify opportunities and optimize conversions.',
          relevance: 'Analyzes user behavior and growth metrics', 
          userJourney: 'Data analysis to growth recommendations', 
          needsSolved: 'User behavior insights and growth opportunities', 
          decisionFactors: 'Data depth and analytical capabilities', 
          usagePattern: 'Regular analysis and reporting', 
          preSelected: false, 
          attributes: this.getDefaultAttributes() 
        }
      ]
    }
    
    // Default personas for general business tools
    return [
      { 
        role: 'Business Operations Manager', 
        description: 'Mid-market company (100-500 employees)', 
        summary: 'Oversees business processes and efficiency. Seeks tools to streamline operations and improve productivity.',
        relevance: 'Manages business operations and processes', 
        userJourney: 'Process evaluation to implementation', 
        needsSolved: 'Operational efficiency and process improvement', 
        decisionFactors: 'ROI and operational impact', 
        usagePattern: 'Strategic implementation and monitoring', 
        preSelected: false, 
        attributes: this.getDefaultAttributes() 
      },
      { 
        role: 'Team Coordinator', 
        description: 'Professional services firm', 
        summary: 'Manages team schedules and project timelines. Needs collaboration tools to keep everyone aligned.',
        relevance: 'Coordinates team activities and projects', 
        userJourney: 'Team coordination and project management', 
        needsSolved: 'Team collaboration and project efficiency', 
        decisionFactors: 'Ease of use and team adoption', 
        usagePattern: 'Daily coordination and communication', 
        preSelected: false, 
        attributes: this.getDefaultAttributes() 
      }
    ]
  }
}