import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const ATTRIBUTE_GENERATION_PROMPT = `You are a UX research expert who creates context-specific attributes for personas based on the research domain and use case.

Your task:
1. Analyze the research context and domain
2. Generate 10 highly relevant, context-specific attributes
3. Each attribute should provide actionable insights for the specific use case
4. Avoid generic attributes - focus on what matters for THIS specific context

IMPORTANT CATEGORY RULES:
You MUST use ONLY these categories:
- "behavioral" - For actions, habits, usage patterns, decision processes
- "technical" - For technology skills, system requirements, integration needs
- "financial" - For budget, pricing, payment, ROI considerations
- "psychological" - For motivations, trust factors, preferences, attitudes
- "situational" - For context, timing, environment, circumstances

IMPORTANT IMPORTANCE RULES:
You MUST use ONLY these importance levels: "high", "medium", "low"

Guidelines:
- For landing pages: focus on conversion, trust, purchase behavior
- For SaaS products: focus on technical skills, workflow needs, integration requirements
- For e-commerce: focus on shopping habits, price sensitivity, brand preferences
- For healthcare: focus on health literacy, care preferences, insurance factors
- For education: focus on learning styles, time commitment, technology comfort
- Make attributes specific and measurable when possible

Output JSON with exactly 10 context-specific attributes:
{
  "attributes": [
    {
      "id": "conversion_intent",
      "name": "Conversion Intent",
      "description": "How likely they are to convert on first visit",
      "category": "behavioral",
      "importance": "high",
      "selected": true
    }
  ]
}`

const ContextAttributeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum(['behavioral', 'technical', 'financial', 'psychological', 'situational']),
  importance: z.enum(['high', 'medium', 'low']),
  selected: z.boolean()
})

const AttributeGenerationSchema = z.object({
  attributes: z.array(ContextAttributeSchema).length(10)
})

export class ContextAttributeGenerator {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7,
    })
  }

  async generateContextAttributes(
    context: ResearchContext,
    domainInfo?: string
  ): Promise<{
    attributes: Array<{
      id: string
      name: string
      description: string
      category: string
      importance: string
      selected: boolean
    }>
  }> {
    const contextInfo = `
Research Context:
- Type: ${context.researchType}
- Subject: ${context.researchSubject}
- Goals: ${context.researchGoals.join(', ')}
- Target Audience: ${context.targetAudience || 'Various user types'}
- Domain: ${context.domainContext || 'General'}

Additional Domain Information:
${domainInfo || 'No additional information'}

Website URL: ${context.websiteUrl || 'Not provided'}
    `.trim()

    const prompt = `Based on this research context, generate 10 highly specific attributes that would be valuable for understanding personas in this domain:

${contextInfo}

CRITICAL: 
1. Analyze what the product/service ACTUALLY does based on the domain information
2. Generate attributes that are SPECIFIC to how these personas would use THIS product
3. For a user testing platform, focus on research-specific attributes, not generic website visitor attributes
4. Each attribute must use ONLY the allowed categories: behavioral, technical, financial, psychological, situational

Focus on attributes that directly relate to ${context.researchSubject} and would influence how these personas interact with or make decisions about it.`

    try {
      const response = await this.model.invoke([
        new SystemMessage(ATTRIBUTE_GENERATION_PROMPT),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        const validated = AttributeGenerationSchema.parse(parsed)
        return validated
      }
    } catch (error) {
      console.error('Context attribute generation error:', error)
    }

    // Intelligent fallback based on research type
    return this.getContextSpecificFallback(context)
  }

  private getContextSpecificFallback(context: ResearchContext) {
    const researchType = context.researchType?.toLowerCase() || ''
    const subject = context.researchSubject?.toLowerCase() || ''

    // Landing page specific attributes
    if (researchType.includes('landing-page') || subject.includes('landing page')) {
      return {
        attributes: [
          {
            id: 'conversion_intent',
            name: 'Conversion Intent',
            description: 'Likelihood to convert on first visit (High/Medium/Low)',
            category: 'behavioral',
            importance: 'high',
            selected: true
          },
          {
            id: 'budget_authority',
            name: 'Budget Authority',
            description: 'Decision-making power for purchases',
            category: 'financial',
            importance: 'high',
            selected: true
          },
          {
            id: 'trust_factors',
            name: 'Trust Factors',
            description: 'What builds trust (testimonials, security badges, etc)',
            category: 'psychological',
            importance: 'high',
            selected: true
          },
          {
            id: 'purchase_timeline',
            name: 'Purchase Timeline',
            description: 'Urgency of their need (immediate/researching/future)',
            category: 'situational',
            importance: 'medium',
            selected: true
          },
          {
            id: 'price_sensitivity',
            name: 'Price Sensitivity',
            description: 'How price impacts their decision',
            category: 'financial',
            importance: 'high',
            selected: true
          },
          {
            id: 'content_preferences',
            name: 'Content Preferences',
            description: 'Preferred content type (video/text/images/demos)',
            category: 'behavioral',
            importance: 'medium',
            selected: true
          },
          {
            id: 'device_preference',
            name: 'Device Preference',
            description: 'Primary device for browsing (mobile/desktop/tablet)',
            category: 'technical',
            importance: 'medium',
            selected: false
          },
          {
            id: 'comparison_behavior',
            name: 'Comparison Behavior',
            description: 'How they compare solutions (features/price/reviews)',
            category: 'behavioral',
            importance: 'medium',
            selected: false
          },
          {
            id: 'objection_points',
            name: 'Common Objections',
            description: 'Main concerns that prevent conversion',
            category: 'psychological',
            importance: 'high',
            selected: false
          },
          {
            id: 'referral_influence',
            name: 'Referral Influence',
            description: 'Impact of recommendations on decisions',
            category: 'psychological',
            importance: 'medium',
            selected: false
          }
        ]
      }
    }

    // SaaS/Software specific attributes
    if (subject.includes('saas') || subject.includes('software') || subject.includes('platform')) {
      return {
        attributes: [
          {
            id: 'technical_proficiency',
            name: 'Technical Proficiency',
            description: 'Comfort level with technology and software',
            category: 'technical',
            importance: 'high',
            selected: true
          },
          {
            id: 'integration_needs',
            name: 'Integration Requirements',
            description: 'Need for connecting with existing tools',
            category: 'technical',
            importance: 'high',
            selected: true
          },
          {
            id: 'team_size',
            name: 'Team Size',
            description: 'Number of users who need access',
            category: 'situational',
            importance: 'medium',
            selected: true
          },
          {
            id: 'workflow_complexity',
            name: 'Workflow Complexity',
            description: 'Sophistication of their processes',
            category: 'behavioral',
            importance: 'high',
            selected: true
          },
          {
            id: 'data_security_needs',
            name: 'Security Requirements',
            description: 'Data security and compliance needs',
            category: 'technical',
            importance: 'high',
            selected: true
          },
          {
            id: 'budget_cycle',
            name: 'Budget Cycle',
            description: 'When they can make purchasing decisions',
            category: 'financial',
            importance: 'medium',
            selected: true
          },
          {
            id: 'feature_priorities',
            name: 'Feature Priorities',
            description: 'Most important features for their use case',
            category: 'behavioral',
            importance: 'high',
            selected: false
          },
          {
            id: 'support_expectations',
            name: 'Support Expectations',
            description: 'Level of support they require',
            category: 'behavioral',
            importance: 'medium',
            selected: false
          },
          {
            id: 'adoption_speed',
            name: 'Adoption Speed',
            description: 'How quickly they adopt new tools',
            category: 'behavioral',
            importance: 'medium',
            selected: false
          },
          {
            id: 'roi_timeline',
            name: 'ROI Timeline',
            description: 'Expected time to see value',
            category: 'financial',
            importance: 'high',
            selected: false
          }
        ]
      }
    }

    // E-commerce specific attributes
    if (subject.includes('commerce') || subject.includes('shop') || subject.includes('store')) {
      return {
        attributes: [
          {
            id: 'shopping_frequency',
            name: 'Shopping Frequency',
            description: 'How often they shop online',
            category: 'behavioral',
            importance: 'high',
            selected: true
          },
          {
            id: 'brand_loyalty',
            name: 'Brand Loyalty',
            description: 'Tendency to stick with known brands',
            category: 'psychological',
            importance: 'medium',
            selected: true
          },
          {
            id: 'cart_abandonment',
            name: 'Cart Abandonment Triggers',
            description: 'What causes them to abandon purchases',
            category: 'behavioral',
            importance: 'high',
            selected: true
          },
          {
            id: 'review_influence',
            name: 'Review Influence',
            description: 'How much reviews affect their decisions',
            category: 'psychological',
            importance: 'high',
            selected: true
          },
          {
            id: 'shipping_expectations',
            name: 'Shipping Expectations',
            description: 'Delivery speed and cost preferences',
            category: 'behavioral',
            importance: 'medium',
            selected: true
          },
          {
            id: 'payment_preferences',
            name: 'Payment Preferences',
            description: 'Preferred payment methods',
            category: 'financial',
            importance: 'medium',
            selected: true
          },
          {
            id: 'deal_seeking',
            name: 'Deal Seeking Behavior',
            description: 'How actively they look for discounts',
            category: 'behavioral',
            importance: 'medium',
            selected: false
          },
          {
            id: 'return_behavior',
            name: 'Return Behavior',
            description: 'Likelihood to return items',
            category: 'behavioral',
            importance: 'medium',
            selected: false
          },
          {
            id: 'category_preferences',
            name: 'Category Preferences',
            description: 'Types of products they typically buy',
            category: 'behavioral',
            importance: 'low',
            selected: false
          },
          {
            id: 'social_shopping',
            name: 'Social Shopping',
            description: 'Influence of social media on purchases',
            category: 'psychological',
            importance: 'medium',
            selected: false
          }
        ]
      }
    }

    // Default fallback for general research
    return {
      attributes: [
        {
          id: 'usage_frequency',
          name: 'Usage Frequency',
          description: 'How often they would use this product/service',
          category: 'behavioral',
          importance: 'high',
          selected: true
        },
        {
          id: 'decision_criteria',
          name: 'Decision Criteria',
          description: 'Key factors in their decision-making',
          category: 'psychological',
          importance: 'high',
          selected: true
        },
        {
          id: 'problem_severity',
          name: 'Problem Severity',
          description: 'How urgent their need is',
          category: 'situational',
          importance: 'high',
          selected: true
        },
        {
          id: 'alternative_solutions',
          name: 'Current Alternatives',
          description: 'What they use now to solve this problem',
          category: 'behavioral',
          importance: 'medium',
          selected: true
        },
        {
          id: 'budget_range',
          name: 'Budget Range',
          description: 'What they can afford to spend',
          category: 'financial',
          importance: 'high',
          selected: true
        },
        {
          id: 'technical_comfort',
          name: 'Technical Comfort',
          description: 'Comfort with technology',
          category: 'technical',
          importance: 'medium',
          selected: true
        },
        {
          id: 'time_availability',
          name: 'Time Availability',
          description: 'Time they can dedicate',
          category: 'situational',
          importance: 'medium',
          selected: false
        },
        {
          id: 'quality_expectations',
          name: 'Quality Expectations',
          description: 'Their standards and expectations',
          category: 'psychological',
          importance: 'medium',
          selected: false
        },
        {
          id: 'support_needs',
          name: 'Support Needs',
          description: 'Level of help they require',
          category: 'behavioral',
          importance: 'medium',
          selected: false
        },
        {
          id: 'adoption_barriers',
          name: 'Adoption Barriers',
          description: 'What prevents them from trying new solutions',
          category: 'psychological',
          importance: 'high',
          selected: false
        }
      ]
    }
  }
}