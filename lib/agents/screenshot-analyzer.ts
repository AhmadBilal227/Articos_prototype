import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'

const SCREENSHOT_ANALYSIS_PROMPT = `You are an expert UI/UX analyst specializing in understanding websites from screenshots. 
Analyze the provided screenshot to extract:
1. The type of business/service
2. Target audience indicators
3. Key value propositions visible
4. Call-to-action buttons and their purposes
5. Design patterns that indicate user demographics
6. Industry and business model
7. Trust indicators and social proof`

const ScreenshotAnalysisSchema = z.object({
  businessType: z.string().describe('Type of business or service identified'),
  industry: z.string().describe('Industry category'),
  primaryPurpose: z.string().describe('Main purpose of the website'),
  visualElements: z.object({
    heroMessage: z.string().optional().describe('Main headline or hero text'),
    callToActions: z.array(z.string()).describe('CTA buttons identified'),
    trustIndicators: z.array(z.string()).describe('Logos, testimonials, certifications'),
    designStyle: z.string().describe('Design style indicating target market')
  }),
  targetAudienceIndicators: z.array(z.object({
    indicator: z.string().describe('What was observed'),
    inference: z.string().describe('What this suggests about the audience')
  })),
  userPersonaHints: z.array(z.string()).describe('Specific user types this appears to target'),
  businessModel: z.string().describe('B2B, B2C, Marketplace, SaaS, etc.')
})

export class ScreenshotAnalyzer {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-5.2',
      temperature: 0.3,
      maxTokens: 2000
    })
  }

  async analyzeScreenshot(screenshotBase64: string, websiteUrl?: string): Promise<any> {
    console.log('\\n📸 [ScreenshotAnalyzer] Starting visual analysis of screenshot')
    
    const prompt = `Analyze this website screenshot${websiteUrl ? ` from ${websiteUrl}` : ''} and provide detailed insights about the business, target audience, and user personas.
    
Focus on:
- Visual hierarchy and what it emphasizes
- Language and tone used in visible text
- Types of people/roles featured in images
- Pricing tiers or plan names that indicate customer segments
- Industry-specific terminology or features
- Company size indicators (enterprise, SMB, individual)

Return a detailed JSON analysis following the required schema.`

    try {
      // Create message with image
      const messages = [
        new SystemMessage(SCREENSHOT_ANALYSIS_PROMPT),
        new HumanMessage({
          content: [
            {
              type: 'text',
              text: prompt
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/png;base64,${screenshotBase64}`,
                detail: 'high'
              }
            }
          ]
        })
      ]

      const response = await this.model.invoke(messages)
      
      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0])
          const validated = ScreenshotAnalysisSchema.parse(parsed)
          
          console.log('\\n✅ [ScreenshotAnalyzer] Visual analysis complete:', {
            businessType: validated.businessType,
            industry: validated.industry,
            targetAudienceCount: validated.targetAudienceIndicators.length,
            personaHintsCount: validated.userPersonaHints.length,
            ctaCount: validated.visualElements.callToActions.length
          })
          
          return validated
        } catch (parseError) {
          console.error('[ScreenshotAnalyzer] Failed to parse response:', parseError)
        }
      }
    } catch (error) {
      console.error('\\n❌ [ScreenshotAnalyzer] Screenshot analysis failed:', error.message)
    }

    // Return null if analysis fails
    return null
  }

  // Convert screenshot buffer to base64
  bufferToBase64(buffer: Buffer): string {
    return buffer.toString('base64')
  }

  // Analyze screenshot from URL (using screenshot service)
  async analyzeFromUrl(url: string, screenshotBuffer: Buffer): Promise<any> {
    const base64 = this.bufferToBase64(screenshotBuffer)
    return this.analyzeScreenshot(base64, url)
  }

  // Extract persona-relevant insights from analysis
  extractPersonaInsights(analysis: any): {
    primaryUsers: string[]
    decisionMakers: string[]
    companySize: string[]
    industries: string[]
  } {
    if (!analysis) {
      return {
        primaryUsers: [],
        decisionMakers: [],
        companySize: [],
        industries: []
      }
    }

    const insights = {
      primaryUsers: analysis.userPersonaHints || [],
      decisionMakers: [],
      companySize: [],
      industries: [analysis.industry]
    }

    // Infer decision makers from CTAs and trust indicators
    const ctaLower = analysis.visualElements?.callToActions?.join(' ').toLowerCase() || ''
    if (ctaLower.includes('enterprise') || ctaLower.includes('demo') || ctaLower.includes('contact sales')) {
      insights.decisionMakers.push('Enterprise Buyer', 'VP/Director Level')
      insights.companySize.push('Enterprise (1000+ employees)')
    }
    if (ctaLower.includes('free trial') || ctaLower.includes('start free')) {
      insights.decisionMakers.push('Individual User', 'Team Lead')
      insights.companySize.push('SMB (10-500 employees)')
    }

    // Infer from business model
    if (analysis.businessModel?.includes('B2B')) {
      insights.decisionMakers.push('Business Decision Maker')
    }
    if (analysis.businessModel?.includes('Marketplace')) {
      insights.primaryUsers.push('Seller', 'Buyer')
    }

    return insights
  }
}