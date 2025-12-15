// Simple title generator using OpenAI Responses API (no LangChain)

export class TitleGenerator {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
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

      const prompt = `Generate a concise title (4-8 words) for this research study:

${contextDescription}

Start with: Researching, Analyzing, Testing, Studying, Evaluating, or Optimizing.
Examples: "Researching SaaS Onboarding Experience", "Analyzing Landing Page Conversion"

Return only the title.`

      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-5.2',
          input: prompt,
          reasoning: { effort: 'none' },
          text: { verbosity: 'low' }
        })
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()
      let title = ''
      
      // Extract text from response
      if (data.output?.[0]?.content?.[0]?.text) {
        title = data.output[0].content[0].text.trim()
      }

      if (!title) {
        throw new Error('No title generated')
      }
      
      // Clean up the title
      const cleanTitle = title
        .replace(/^["']|["']$/g, '') // Remove quotes
        .split(' ')
        .map((word, index) => {
          // Capitalize first word and action words
          if (index === 0 || ['researching', 'analyzing', 'testing', 'studying', 'evaluating', 'optimizing'].includes(word.toLowerCase())) {
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          }
          // Keep articles lowercase unless first word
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
        return `Analyzing ${domain} Landing Page`
      }
      return 'Analyzing Landing Page Experience'
    }
    
    if (context.researchSubject) {
      if (context.researchSubject.toLowerCase().includes('landing page')) {
        return 'Researching Landing Page Optimization'
      }
      if (context.researchSubject.toLowerCase().includes('website')) {
        return 'Analyzing Website User Experience'
      }
      return `Researching ${context.researchSubject}`
    }
    
    return 'User Research Study'
  }

  // Method to update title based on research progress
  async updateTitle(originalTitle: string, progressContext: {
    phase?: string
    personasGenerated?: boolean
    insightsGathered?: boolean
    analysisComplete?: boolean
  }): Promise<string> {
    // Keep the original title for now
    return originalTitle
  }
}