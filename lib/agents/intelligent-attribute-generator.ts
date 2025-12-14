import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'

const INTELLIGENT_ATTRIBUTE_PROMPT = `You are an expert in user research who creates context-specific attributes based on deep product understanding.

Your task:
1. Analyze the product/service and its ecosystem
2. Understand what factors influence user behavior in this context
3. Generate attributes that provide actionable insights
4. Focus on attributes that differentiate personas and guide product decisions

CRITICAL RULES for categories - you MUST use ONLY these:
- "behavioral" - Actions, habits, usage patterns, workflows, decision processes
- "technical" - Technology skills, tool preferences, integration needs, technical requirements
- "financial" - Budget, pricing sensitivity, ROI expectations, payment preferences
- "psychological" - Motivations, fears, trust factors, attitudes, beliefs, preferences
- "situational" - Context, environment, timing, constraints, circumstances

For importance, use ONLY: "high", "medium", "low"

Consider the product type and generate relevant attributes:
- For B2B: focus on workflow integration, team dynamics, ROI, compliance
- For B2C: focus on lifestyle fit, convenience, personal value, social factors
- For technical products: focus on skill levels, integration needs, support requirements
- For consumer products: focus on lifestyle, preferences, usage context
- For platforms: focus on engagement patterns, network effects, content creation`

const IntelligentAttributeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum(['behavioral', 'technical', 'financial', 'psychological', 'situational']),
  importance: z.enum(['high', 'medium', 'low']),
  rationale: z.string().describe('Why this attribute matters for this product'),
  exampleValues: z.array(z.string()).describe('Example values for this attribute'),
  selected: z.boolean()
})

const AttributeSetSchema = z.object({
  attributes: z.array(IntelligentAttributeSchema).length(10),
  attributeRationale: z.string().describe('Overall logic for attribute selection')
})

export class IntelligentAttributeGenerator {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7,
    })
  }

  async generateIntelligentAttributes(
    context: ResearchContext,
    researchAnalysis: any,
    personas: any[]
  ): Promise<{
    attributes: Array<{
      id: string
      name: string
      description: string
      category: string
      importance: string
      rationale?: string
      exampleValues?: string[]
      selected: boolean
    }>
    attributeRationale?: string
  }> {
    const personaSummary = personas.slice(0, 5).map(p => 
      `${p.role}: ${p.relevance} | Journey: ${p.userJourney} | Needs: ${p.needsSolved}`
    ).join('\n')

    const prompt = `Generate 10 context-specific attributes for understanding personas in the context of ${context.researchSubject}:

Product Analysis:
- Purpose: ${researchAnalysis.productAnalysis?.corePurpose || 'Product purpose being analyzed'}
- Problems Solved: ${researchAnalysis.productAnalysis?.problemsSolved?.join(', ') || 'Problem identification in progress'}
- Value Prop: ${researchAnalysis.productAnalysis?.valueProposition || 'Value proposition analysis ongoing'}
- Use Cases: ${researchAnalysis.productAnalysis?.primaryUseCases?.join(', ') || 'Use cases being identified'}

Industry: ${researchAnalysis.marketAnalysis?.industry || 'Industry analysis in progress'}
Workflow: ${researchAnalysis.workflowContext?.typicalWorkflow || 'Workflow analysis ongoing'}
Usage Frequency: ${researchAnalysis.workflowContext?.frequencyOfUse || 'Usage patterns being studied'}

Key Personas Being Researched:
${personaSummary}

PERSONA-SPECIFIC ATTRIBUTE REQUIREMENTS:
Create attributes that help differentiate between the specific persona roles identified above:
${personas.map(p => `- ${p.role}`).join('\n')}

Consider the unique characteristics of each role:
- Their different expertise levels and professional backgrounds
- Their decision-making criteria and authority levels
- Their usage patterns and interaction preferences
- Their specific needs and pain points for THIS product
- What would make each persona distinct from the others

Generate attributes that would help us understand how these different roles would:
- Use the product differently
- Have different decision criteria
- Require different features or approaches
- Have varying levels of technical expertise
- Operate in different contexts or constraints

CRITICAL OUTPUT REQUIREMENTS:
1. Return exactly 10 attributes in valid JSON format
2. Use ONLY these categories: "behavioral", "technical", "financial", "psychological", "situational"
3. Use ONLY these importance levels: "high", "medium", "low"
4. Each attribute needs all required fields: id, name, description, category, importance, rationale, exampleValues, selected
5. Select exactly 6-7 attributes as "selected": true
6. Make attributes specific to differentiating between THESE personas

OUTPUT FORMAT:
{
  "attributes": [
    {
      "id": "attribute_id_here",
      "name": "Attribute Name",
      "description": "What this attribute measures",
      "category": "behavioral",
      "importance": "high",
      "rationale": "Why this matters for this product",
      "exampleValues": ["Value 1", "Value 2", "Value 3"],
      "selected": true
    }
  ],
  "attributeRationale": "Explanation of attribute selection logic"
}`

    try {
      const response = await this.model.invoke([
        new SystemMessage(INTELLIGENT_ATTRIBUTE_PROMPT),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      
      // Try to extract JSON more robustly
      let parsed = null
      
      // Method 1: Look for JSON block
      const jsonMatch = content.match(/```json\s*(\{[\s\S]*?\})\s*```/)
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[1])
        } catch (e) {
          console.error('JSON block parsing failed:', e)
        }
      }
      
      // Method 2: Look for any JSON object
      if (!parsed) {
        const objectMatch = content.match(/\{[\s\S]*\}/)
        if (objectMatch) {
          try {
            // Clean common JSON issues
            let jsonStr = objectMatch[0]
            // Fix trailing commas
            jsonStr = jsonStr.replace(/,(\s*[}\]])/g, '$1')
            // Fix single quotes to double quotes
            jsonStr = jsonStr.replace(/'/g, '"')
            parsed = JSON.parse(jsonStr)
          } catch (e) {
            console.error('Object parsing failed:', e)
          }
        }
      }
      
      if (parsed) {
        try {
          // Validate and clean the attributes before schema validation
          const cleanedAttributes = this.cleanAndValidateAttributes(parsed)
          const validated = AttributeSetSchema.parse(cleanedAttributes)
          return validated
        } catch (e) {
          console.error('Validation failed:', e)
        }
      }
    } catch (error) {
      console.error('Intelligent attribute generation error:', error)
      if (error instanceof z.ZodError) {
        console.error('Zod validation errors:', error.errors)
      }
    }

    // Intelligent fallback based on product type
    return this.generateSmartFallback(researchAnalysis, context, personas)
  }

  private cleanAndValidateAttributes(parsed: any) {
    // Ensure we have the correct structure
    if (!parsed.attributes || !Array.isArray(parsed.attributes)) {
      throw new Error('Invalid attributes structure')
    }

    const validCategories = ['behavioral', 'technical', 'financial', 'psychological', 'situational']
    const validImportance = ['high', 'medium', 'low']

    const cleanedAttributes = parsed.attributes.slice(0, 10).map((attr: any, index: number) => ({
      id: attr.id || `attr_${index + 1}`,
      name: attr.name || `Attribute ${index + 1}`,
      description: attr.description || 'Attribute description',
      category: validCategories.includes(attr.category) ? attr.category : 'behavioral',
      importance: validImportance.includes(attr.importance) ? attr.importance : 'medium',
      rationale: attr.rationale || 'Important for persona differentiation',
      exampleValues: Array.isArray(attr.exampleValues) ? attr.exampleValues : ['Example 1', 'Example 2'],
      selected: typeof attr.selected === 'boolean' ? attr.selected : false
    }))

    // Ensure exactly 6-7 attributes are selected
    let selectedCount = cleanedAttributes.filter(attr => attr.selected).length
    if (selectedCount < 6) {
      // Select the first 6 attributes
      cleanedAttributes.slice(0, 6).forEach(attr => attr.selected = true)
    } else if (selectedCount > 7) {
      // Deselect some attributes to get to 7
      let deselected = 0
      cleanedAttributes.forEach(attr => {
        if (attr.selected && deselected < selectedCount - 7) {
          attr.selected = false
          deselected++
        }
      })
    }

    return {
      attributes: cleanedAttributes,
      attributeRationale: parsed.attributeRationale || 'Attributes selected based on product context and persona differentiation needs'
    }
  }

  private generateSmartFallback(researchAnalysis: any, context: ResearchContext, personas?: any[]) {
    // Safely extract research data with fallbacks
    const industry = researchAnalysis?.marketAnalysis?.industry?.toLowerCase() || ''
    const purpose = researchAnalysis?.productAnalysis?.corePurpose?.toLowerCase() || ''
    const primaryUseCases = researchAnalysis?.productAnalysis?.primaryUseCases || ['General usage', 'Core functionality']
    
    // Generate persona-specific attributes based on actual generated personas
    const personaRoles = personas?.map(p => p.role.toLowerCase()) || []
    const hasManagerialRoles = personaRoles.some(role => 
      role.includes('manager') || role.includes('director') || role.includes('lead')
    )
    const hasTechnicalRoles = personaRoles.some(role => 
      role.includes('engineer') || role.includes('developer') || role.includes('technical')
    )
    const hasCreativeRoles = personaRoles.some(role => 
      role.includes('designer') || role.includes('creative') || role.includes('ux')
    )
    const hasMarketingRoles = personaRoles.some(role => 
      role.includes('marketing') || role.includes('growth') || role.includes('campaign')
    )
    
    // Base attributes that apply to most products
    const baseAttributes = [
      {
        id: 'usage_frequency',
        name: 'Usage Frequency',
        description: 'How often they interact with the product',
        category: 'behavioral' as const,
        importance: 'high' as const,
        rationale: 'Helps identify power users vs casual users',
        exampleValues: ['Daily', 'Weekly', '2-3 times per month', 'Occasionally'],
        selected: true
      },
      {
        id: 'primary_use_case',
        name: 'Primary Use Case',
        description: 'Main reason for using the product',
        category: 'behavioral' as const,
        importance: 'high' as const,
        rationale: 'Determines feature priorities and user journey',
        exampleValues: primaryUseCases.slice(0, 4),
        selected: true
      },
      {
        id: 'decision_criteria',
        name: 'Decision Criteria',
        description: 'Key factors influencing their choice',
        category: 'psychological' as const,
        importance: 'high' as const,
        rationale: 'Guides positioning and value communication',
        exampleValues: ['Price', 'Features', 'Ease of use', 'Integration', 'Support'],
        selected: true
      }
    ]

    // Add persona-specific attributes based on detected role types
    const contextAttributes = []

    // Add managerial attributes if we have manager/director roles
    if (hasManagerialRoles) {
      contextAttributes.push(
        {
          id: 'budget_authority',
          name: 'Budget Authority',
          description: 'Level of financial decision-making power',
          category: 'financial' as const,
          importance: 'high' as const,
          rationale: 'Different management levels have different spending authority',
          exampleValues: ['$0-1K', '$1K-10K', '$10K-100K', '$100K+'],
          selected: true
        },
        {
          id: 'team_size',
          name: 'Team Size Managed',
          description: 'Number of people they manage or influence',
          category: 'situational' as const,
          importance: 'medium' as const,
          rationale: 'Team size affects tool requirements and adoption patterns',
          exampleValues: ['Individual contributor', '2-5 people', '6-20 people', '20+ people'],
          selected: true
        }
      )
    }

    // Add technical attributes if we have technical roles
    if (hasTechnicalRoles) {
      contextAttributes.push(
        {
          id: 'technical_expertise',
          name: 'Technical Expertise Level',
          description: 'Level of technical skills and implementation capability',
          category: 'technical' as const,
          importance: 'high' as const,
          rationale: 'Technical skill level affects tool adoption and usage patterns',
          exampleValues: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
          selected: true
        }
      )
    }

    // Add creative attributes if we have design/creative roles
    if (hasCreativeRoles) {
      contextAttributes.push(
        {
          id: 'design_process_stage',
          name: 'Primary Design Process Stage',
          description: 'Main stage of design process they focus on',
          category: 'behavioral' as const,
          importance: 'medium' as const,
          rationale: 'Different design stages require different tool capabilities',
          exampleValues: ['Research & Discovery', 'Ideation & Concepts', 'Prototyping', 'Testing & Validation'],
          selected: false
        }
      )
    }

    // Add marketing attributes if we have marketing roles
    if (hasMarketingRoles) {
      contextAttributes.push(
        {
          id: 'campaign_complexity',
          name: 'Campaign Complexity Level',
          description: 'Complexity of marketing campaigns they typically manage',
          category: 'behavioral' as const,
          importance: 'medium' as const,
          rationale: 'Campaign complexity affects tool feature requirements',
          exampleValues: ['Simple single-channel', 'Multi-channel', 'Integrated campaigns', 'Enterprise-level'],
          selected: false
        }
      )
    }

    // Add general B2B/SaaS attributes if applicable (avoid duplicates)
    if (industry.includes('software') || industry.includes('saas') || industry.includes('b2b')) {
      // Only add integration priority if we don't already have technical attributes
      if (!hasTechnicalRoles) {
        contextAttributes.push(
          {
            id: 'integration_priority',
            name: 'Integration Priority',
            description: 'Need for connecting with other tools',
            category: 'technical' as const,
            importance: 'high' as const,
            rationale: 'Determines technical requirements and adoption barriers',
            exampleValues: ['Critical', 'Important', 'Nice to have', 'Not needed'],
            selected: true
          }
        )
      }
    }

    // Consumer/B2C attributes
    if (industry.includes('consumer') || industry.includes('b2c') || purpose.includes('personal')) {
      contextAttributes.push(
        {
          id: 'lifestyle_fit',
          name: 'Lifestyle Fit',
          description: 'How the product fits into their life',
          category: 'situational' as const,
          importance: 'high' as const,
          rationale: 'Influences adoption and retention',
          exampleValues: ['Essential daily tool', 'Occasional helper', 'Hobby enhancer', 'Problem solver'],
          selected: true
        },
        {
          id: 'price_sensitivity',
          name: 'Price Sensitivity',
          description: 'How price affects their decisions',
          category: 'financial' as const,
          importance: 'high' as const,
          rationale: 'Guides pricing strategy and positioning',
          exampleValues: ['Very sensitive', 'Moderate', 'Value-focused', 'Premium willing'],
          selected: true
        }
      )
    }

    // Platform/Marketplace attributes
    if (purpose.includes('platform') || purpose.includes('marketplace') || purpose.includes('community')) {
      contextAttributes.push(
        {
          id: 'engagement_level',
          name: 'Engagement Level',
          description: 'Depth of platform participation',
          category: 'behavioral' as const,
          importance: 'high' as const,
          rationale: 'Predicts value creation and retention',
          exampleValues: ['Creator', 'Active participant', 'Regular consumer', 'Occasional browser'],
          selected: true
        },
        {
          id: 'network_influence',
          name: 'Network Influence',
          description: 'Their influence on other users',
          category: 'psychological' as const,
          importance: 'medium' as const,
          rationale: 'Identifies key advocates and growth drivers',
          exampleValues: ['Influencer', 'Connector', 'Contributor', 'Consumer'],
          selected: false
        }
      )
    }

    // Fill remaining slots with relevant attributes
    const additionalAttributes = [
      {
        id: 'adoption_timeline',
        name: 'Adoption Timeline',
        description: 'When they typically adopt new solutions',
        category: 'behavioral' as const,
        importance: 'medium' as const,
        rationale: 'Helps with launch strategy and messaging',
        exampleValues: ['Early adopter', 'Fast follower', 'Mainstream', 'Late adopter'],
        selected: false
      },
      {
        id: 'support_expectations',
        name: 'Support Expectations',
        description: 'Level of support they need',
        category: 'behavioral' as const,
        importance: 'medium' as const,
        rationale: 'Impacts support strategy and costs',
        exampleValues: ['Self-service', 'Occasional help', 'Regular support', 'High touch'],
        selected: false
      },
      {
        id: 'trust_builders',
        name: 'Trust Builders',
        description: 'What builds trust for them',
        category: 'psychological' as const,
        importance: 'high' as const,
        rationale: 'Guides credibility and conversion strategies',
        exampleValues: ['Peer reviews', 'Expert endorsements', 'Free trials', 'Brand reputation'],
        selected: false
      },
      {
        id: 'workflow_maturity',
        name: 'Workflow Maturity',
        description: 'Sophistication of current processes',
        category: 'situational' as const,
        importance: 'medium' as const,
        rationale: 'Determines onboarding needs and feature adoption',
        exampleValues: ['Ad-hoc', 'Basic processes', 'Established', 'Optimized'],
        selected: false
      }
    ]

    // Combine and return exactly 10 attributes
    const allAttributes = [
      ...baseAttributes,
      ...contextAttributes,
      ...additionalAttributes
    ].slice(0, 10)

    return {
      attributes: allAttributes,
      attributeRationale: `Attributes selected based on ${researchAnalysis.marketAnalysis.industry} industry patterns and ${researchAnalysis.productAnalysis.corePurpose}`
    }
  }
}