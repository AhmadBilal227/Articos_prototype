import { DeepResearchAgent } from './deep-research-agent'
import { AdvancedWebScraper } from './advanced-web-scraper'

export class WebsiteAnalyzer {
  private deepResearchAgent: DeepResearchAgent
  private webScraper: AdvancedWebScraper

  constructor(tavilyApiKey: string, openaiApiKey: string) {
    this.deepResearchAgent = new DeepResearchAgent(tavilyApiKey, openaiApiKey)
    this.webScraper = new AdvancedWebScraper()
  }

  async analyzeWebsite(url: string): Promise<{
    url: string
    title?: string
    description: string
    features: string[]
    targetAudience: string
    screenshotUrl?: string
    industry?: string
    businessType?: string
    callsToAction?: string[]
    success?: boolean
  }> {
    console.log('[WebsiteAnalyzer] Starting comprehensive analysis for:', url)
    const cleanUrl = this.normalizeUrl(url)
    
    try {
      // Try direct scraping first for immediate, rich context
      let scrapedData = null
      try {
        console.log('[WebsiteAnalyzer] Attempting direct web scraping...')
        scrapedData = await this.webScraper.scrapeWebsite(cleanUrl)
        console.log('[WebsiteAnalyzer] Direct scraping successful:', {
          title: scrapedData.title,
          industry: scrapedData.industry,
          businessType: scrapedData.businessType,
          featuresCount: scrapedData.features.length
        })
      } catch (scrapingError) {
        console.warn('[WebsiteAnalyzer] Direct scraping failed, will use research fallback:', scrapingError.message)
      }

      // Use scraped data if available, otherwise fall back to research
      if (scrapedData) {
        return {
          url: cleanUrl,
          title: scrapedData.title,
          description: scrapedData.description || this.generateDescriptionFromContext(scrapedData),
          features: scrapedData.features.length > 0 ? scrapedData.features : this.extractFeaturesFromContent(scrapedData),
          targetAudience: scrapedData.targetAudience.join(', ') || this.inferTargetAudienceFromContent(scrapedData),
          screenshotUrl: this.generateScreenshotUrl(cleanUrl),
          industry: scrapedData.industry,
          businessType: scrapedData.businessType,
          callsToAction: scrapedData.callsToAction,
          success: true
        }
      }

      // Fallback to research-based analysis
      console.log('[WebsiteAnalyzer] Using research-based analysis as fallback...')
      const research = await this.deepResearchAgent.executeSearch(
        `${cleanUrl} website purpose features target audience value proposition`,
        { 
          maxResults: 5, 
          searchDepth: 'advanced',
          includeAnswer: true 
        }
      )

      const description = research.answer || await this.fallbackAnalysis(cleanUrl)
      
      // If still no description, try simpler search
      if (description === 'Website analysis in progress...') {
        const simpleSearch = await this.deepResearchAgent.executeSearch(
          cleanUrl,
          { maxResults: 3, searchDepth: 'advanced' }
        )
        if (simpleSearch.answer) {
          return {
            url: cleanUrl,
            description: this.formatDescription(simpleSearch.answer),
            features: this.extractFeatures(simpleSearch.answer),
            targetAudience: this.extractTargetAudience(simpleSearch.answer),
            screenshotUrl: this.generateScreenshotUrl(cleanUrl),
            success: true
          }
        }
      }
      
      return {
        url: cleanUrl,
        description: this.formatDescription(description),
        features: this.extractFeatures(description),
        targetAudience: this.extractTargetAudience(description),
        screenshotUrl: this.generateScreenshotUrl(cleanUrl),
        success: true
      }

    } catch (error) {
      console.error('[WebsiteAnalyzer] Analysis failed:', error)
      return {
        url: cleanUrl,
        description: `Analyzing ${cleanUrl} - comprehensive analysis will be available after system optimization.`,
        features: await this.generateFallbackFeatures(cleanUrl),
        targetAudience: 'Business professionals and decision makers',
        screenshotUrl: this.generateScreenshotUrl(cleanUrl),
        success: false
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
    // Clean up the description and make it natural
    const cleaned = description
      .replace(/•\s*/g, '') // Remove existing bullet points
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s+/g, ' ') // Normalize multiple spaces
      .trim()
    
    // If it's already well-formatted, return as is
    if (cleaned.length > 50 && cleaned.includes(' ')) {
      return cleaned
    }
    
    // Otherwise, return a default message
    return description
  }

  private generateScreenshotUrl(url: string): string {
    // Use our screenshot API endpoint with Playwright
    return `/api/screenshot?url=${encodeURIComponent(url)}`
  }

  private generateDescriptionFromContext(scrapedData: any): string {
    const { title, businessType, industry, headings, content } = scrapedData
    
    let description = title || 'Website'
    
    if (businessType && businessType !== 'Business') {
      description += ` - ${businessType}`
    }
    
    if (industry && industry !== 'General Business') {
      description += ` focused on ${industry.toLowerCase()}`
    }
    
    // Add key features or purpose from headings
    if (headings.h1?.length > 0) {
      const mainHeading = headings.h1[0]
      if (mainHeading && mainHeading !== title) {
        description += `. ${mainHeading}`
      }
    }
    
    // Add from meta description or first paragraph if available
    if (scrapedData.description && scrapedData.description !== 'No description available') {
      return scrapedData.description
    }
    
    if (content.paragraphs?.length > 0) {
      const firstParagraph = content.paragraphs[0]
      if (firstParagraph && firstParagraph.length > 20 && firstParagraph.length < 200) {
        description = firstParagraph
      }
    }
    
    return description
  }

  private extractFeaturesFromContent(scrapedData: any): string[] {
    const features: string[] = []
    
    // Use extracted features from scraper
    if (scrapedData.features?.length > 0) {
      features.push(...scrapedData.features)
    }
    
    // Add conversion elements as features
    if (scrapedData.conversionElements?.features?.length > 0) {
      features.push(...scrapedData.conversionElements.features)
    }
    
    // Extract from headings
    scrapedData.headings?.h2?.forEach((heading: string) => {
      if (heading && heading.length < 60 && 
          (heading.toLowerCase().includes('feature') ||
           heading.toLowerCase().includes('service') ||
           heading.toLowerCase().includes('capability'))) {
        features.push(heading)
      }
    })
    
    // Add business type specific features
    if (scrapedData.businessType === 'E-commerce') {
      features.push('Online shopping', 'Product catalog', 'Secure checkout')
    } else if (scrapedData.businessType === 'SaaS/Technology') {
      features.push('Cloud platform', 'API integration', 'Dashboard analytics')
    }
    
    return features.length > 0 ? features.slice(0, 8) : ['Core platform capabilities']
  }

  private inferTargetAudienceFromContent(scrapedData: any): string {
    // Use extracted target audience
    if (scrapedData.targetAudience?.length > 0) {
      return scrapedData.targetAudience.join(', ')
    }
    
    // Infer from business type and industry
    const { businessType, industry } = scrapedData
    
    if (industry === 'Arts') {
      return 'Art collectors, gallery directors, artists, art enthusiasts'
    } else if (industry === 'E-commerce') {
      return 'Online shoppers, retail customers, business buyers'
    } else if (industry === 'Technology') {
      return 'Software developers, product managers, technical teams'
    } else if (industry === 'Healthcare') {
      return 'Healthcare providers, patients, medical professionals'
    } else if (industry === 'Education') {
      return 'Students, educators, academic institutions'
    } else if (businessType === 'SaaS/Technology') {
      return 'Business professionals, technical teams, decision makers'
    } else if (businessType === 'E-commerce') {
      return 'Consumers, online shoppers, retail customers'
    }
    
    return 'Business professionals and stakeholders'
  }

  private async generateFallbackFeatures(url: string): Promise<string[]> {
    const domain = url.replace(/https?:\/\//, '').split('/')[0].toLowerCase()
    
    // Domain-based feature inference
    if (domain.includes('art') || domain.includes('gallery')) {
      return ['Art collection showcase', 'Artist portfolios', 'Exhibition information', 'Online gallery']
    } else if (domain.includes('shop') || domain.includes('store')) {
      return ['Product catalog', 'Shopping cart', 'Secure checkout', 'Customer reviews']
    } else if (domain.includes('app') || domain.includes('saas')) {
      return ['Software platform', 'User dashboard', 'API access', 'Cloud integration']
    } else if (domain.includes('health') || domain.includes('med')) {
      return ['Patient management', 'Healthcare services', 'Medical information', 'Appointment booking']
    } else if (domain.includes('edu') || domain.includes('learn')) {
      return ['Educational content', 'Course materials', 'Learning management', 'Student resources']
    }
    
    return ['Professional services', 'Business solutions', 'Customer support', 'Online platform']
  }

  async cleanup(): Promise<void> {
    if (this.webScraper) {
      await this.webScraper.close()
    }
  }
}