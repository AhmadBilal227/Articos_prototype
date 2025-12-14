import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'

const TITLE_GENERATION_PROMPT = `You are an expert at creating concise, descriptive titles for user research studies.

Your task:
1. Analyze the research context provided
2. Create a short, descriptive title (4-8 words) that captures the essence of the study
3. Focus on what is being researched and the research goal
4. Use action-oriented language when possible

EXAMPLES:
- "Researching e-commerce checkout flow"
- "Analyzing SaaS onboarding experience" 
- "Testing landing page conversion"
- "Studying mobile app navigation"
- "Evaluating B2B dashboard usability"
- "Optimizing product discovery flow"

GUIDELINES:
- Keep it under 8 words
- Use present tense action words (researching, analyzing, testing, studying, evaluating)
- Be specific about what's being studied
- Avoid generic terms like "project" or "study"
- Focus on the user experience or business aspect being examined`

export class TitleGenerator {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3, // Lower temperature for more consistent, focused titles
    })
  }

  async generateTitle(context: {
    researchSubject?: string
    researchGoals?: string[]
    websiteUrl?: string
    researchType?: string
    currentUnderstanding?: string
  }): Promise<string> {
    try {
      // Build context description
      const contextParts = []
      
      if (context.researchSubject) {
        contextParts.push(`Subject: ${context.researchSubject}`)
      }
      
      if (context.websiteUrl) {
        contextParts.push(`Website: ${context.websiteUrl}`)
      }
      
      if (context.researchType) {
        contextParts.push(`Type: ${context.researchType}`)
      }
      
      if (context.researchGoals && context.researchGoals.length > 0) {
        contextParts.push(`Goals: ${context.researchGoals.join(', ')}`)
      }

      const contextDescription = contextParts.join('\n')

      const prompt = `Generate a concise title for this user research study:

${contextDescription}

Requirements:
- 4-8 words maximum
- Start with an action verb (Researching, Analyzing, Testing, Studying, Evaluating, Optimizing)
- Be specific about what's being studied
- Focus on the user experience or business goal

Return only the title, nothing else.`

      const response = await this.model.invoke([
        new SystemMessage(TITLE_GENERATION_PROMPT),
        new HumanMessage(prompt)
      ])

      const title = response.content.toString().trim()
      
      // Clean up the title - remove quotes, ensure proper capitalization
      const cleanTitle = title
        .replace(/^["']|["']$/g, '') // Remove quotes
        .split(' ')
        .map((word, index) => {
          // Capitalize first word and important words
          if (index === 0 || ['researching', 'analyzing', 'testing', 'studying', 'evaluating', 'optimizing'].includes(word.toLowerCase())) {
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          }
          // Keep articles and prepositions lowercase unless they're the first word
          if (['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'].includes(word.toLowerCase())) {
            return word.toLowerCase()
          }
          // Capitalize other words
          return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        })
        .join(' ')

      return cleanTitle || this.generateFallbackTitle(context)
    } catch (error) {
      console.error('Title generation error:', error)
      return this.generateFallbackTitle(context)
    }
  }

  private generateFallbackTitle(context: {
    researchSubject?: string
    websiteUrl?: string
    researchType?: string
  }): string {
    // Generate a reasonable fallback based on available context
    if (context.researchType === 'landing-page-url' || context.researchType === 'landing-page-screenshot') {
      if (context.websiteUrl) {
        const domain = context.websiteUrl.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
        return `Analyzing ${domain} landing page`
      }
      return 'Analyzing landing page experience'
    }
    
    if (context.researchSubject) {
      if (context.researchSubject.toLowerCase().includes('landing page')) {
        return 'Researching landing page optimization'
      }
      if (context.researchSubject.toLowerCase().includes('website')) {
        return 'Analyzing website user experience'
      }
      return `Researching ${context.researchSubject}`
    }
    
    return 'User research study'
  }

  // Method to update title based on research progress
  async updateTitle(originalTitle: string, progressContext: {
    phase?: string
    personasGenerated?: boolean
    insightsGathered?: boolean
    analysisComplete?: boolean
  }): Promise<string> {
    // For now, keep the original title
    // In the future, we could modify titles based on progress
    // e.g., "Researching..." -> "Analyzing..." -> "Optimizing..."
    return originalTitle
  }
}