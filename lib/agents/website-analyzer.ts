import { DeepResearchAgent } from './deep-research-agent'

export class WebsiteAnalyzer {
  private deepResearchAgent: DeepResearchAgent

  constructor(tavilyApiKey: string, openaiApiKey: string) {
    this.deepResearchAgent = new DeepResearchAgent(tavilyApiKey, openaiApiKey)
  }

  async analyzeWebsite(url: string): Promise<{
    url: string
    description: string
    features: string[]
    targetAudience: string
    screenshotUrl?: string
  }> {
    try {
      // Clean up URL
      const cleanUrl = this.normalizeUrl(url)
      
      // Research the website
      const research = await this.deepResearchAgent.executeSearch(
        `${cleanUrl} website purpose features target audience value proposition`,
        { 
          maxResults: 5, 
          searchDepth: 'advanced',
          includeAnswer: true 
        }
      )

      // Extract key information
      const description = research.answer || await this.fallbackAnalysis(cleanUrl)
      
      // If still no description, try simpler search
      if (description === 'Website analysis in progress...') {
        const simpleSearch = await this.deepResearchAgent.executeSearch(
          cleanUrl,
          { maxResults: 3, searchDepth: 'basic' }
        )
        if (simpleSearch.answer) {
          return {
            url: cleanUrl,
            description: this.formatDescription(simpleSearch.answer),
            features: this.extractFeatures(simpleSearch.answer),
            targetAudience: this.extractTargetAudience(simpleSearch.answer),
            screenshotUrl: this.generateScreenshotUrl(cleanUrl)
          }
        }
      }
      
      // Parse features and audience from the research
      const features = this.extractFeatures(description)
      const targetAudience = this.extractTargetAudience(description)
      
      // Generate screenshot URL
      const screenshotUrl = this.generateScreenshotUrl(cleanUrl)

      return {
        url: cleanUrl,
        description: this.formatDescription(description),
        features,
        targetAudience,
        screenshotUrl
      }
    } catch (error) {
      console.error('Website analysis error:', error)
      // Return basic info even on error
      return {
        url: this.normalizeUrl(url),
        description: `• Website: ${url}\n• Unable to retrieve detailed information\n• Will analyze based on user feedback`,
        features: ['Website features to be determined'],
        targetAudience: 'Target audience to be identified',
        screenshotUrl: this.generateScreenshotUrl(url)
      }
    }
  }
  
  private async fallbackAnalysis(url: string): Promise<string> {
    // Try to infer from domain name
    const domain = url.replace(/https?:\/\//, '').split('/')[0]
    
    if (domain.includes('shop') || domain.includes('store')) {
      return 'E-commerce platform for online shopping'
    }
    if (domain.includes('blog') || domain.includes('news')) {
      return 'Content platform for articles and information'
    }
    if (domain.includes('app') || domain.includes('saas')) {
      return 'Software application or service platform'
    }
    
    return 'Website analysis in progress...'
  }

  private normalizeUrl(url: string): string {
    // Add protocol if missing
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url
    }
    
    // Remove trailing slash
    return url.replace(/\/$/, '')
  }

  private extractFeatures(description: string): string[] {
    const features = []
    
    if (description.toLowerCase().includes('ai')) {
      features.push('AI-powered capabilities')
    }
    if (description.toLowerCase().includes('research')) {
      features.push('Research tools')
    }
    if (description.toLowerCase().includes('validation')) {
      features.push('Validation features')
    }
    if (description.toLowerCase().includes('analytics')) {
      features.push('Analytics dashboard')
    }
    
    return features.length > 0 ? features : ['Core platform features']
  }

  private extractTargetAudience(description: string): string {
    const lower = description.toLowerCase()
    
    if (lower.includes('ux') || lower.includes('designer')) {
      return 'UX designers and researchers'
    }
    if (lower.includes('product manager')) {
      return 'Product managers and teams'
    }
    if (lower.includes('developer')) {
      return 'Developers and technical teams'
    }
    if (lower.includes('business')) {
      return 'Business professionals'
    }
    
    return 'Digital professionals and teams'
  }

  private formatDescription(description: string): string {
    // Format as bullet points for key features
    const lines = description.split('.').filter(line => line.trim())
    const formatted = lines.slice(0, 4).map(line => `• ${line.trim()}`).join('\n')
    return formatted || description
  }

  private generateScreenshotUrl(url: string): string {
    // In a real implementation, this would capture an actual screenshot
    // For now, we'll use a placeholder that could be replaced with a real screenshot service
    return `/api/screenshot?url=${encodeURIComponent(url)}`
  }
}