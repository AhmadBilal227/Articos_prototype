import { chromium, Browser, Page } from 'playwright'
import * as cheerio from 'cheerio'

export interface ScrapedContent {
  url: string
  title: string
  description: string
  metaTags: {
    keywords?: string
    author?: string
    robots?: string
    viewport?: string
    ogTitle?: string
    ogDescription?: string
    ogImage?: string
    ogType?: string
    twitterCard?: string
    twitterTitle?: string
    twitterDescription?: string
    twitterImage?: string
  }
  structuredData: any[]
  headings: {
    h1: string[]
    h2: string[]
    h3: string[]
  }
  content: {
    paragraphs: string[]
    navigation: string[]
    buttons: string[]
    forms: string[]
    links: string[]
  }
  features: string[]
  callsToAction: string[]
  businessType: string
  industry: string
  targetAudience: string[]
  conversionElements: {
    pricing: string[]
    testimonials: string[]
    features: string[]
    benefits: string[]
  }
  technicalInfo: {
    frameworks: string[]
    technologies: string[]
    performance: {
      loadTime?: number
      pageSize?: number
    }
  }
  accessibility: {
    altTexts: boolean
    headingStructure: boolean
    skipLinks: boolean
    ariaLabels: boolean
  }
  seoAnalysis: {
    titleLength: number
    metaDescriptionLength: number
    hasH1: boolean
    imageAltTags: number
    internalLinks: number
    externalLinks: number
  }
}

export class AdvancedWebScraper {
  private browser: Browser | null = null
  private readonly timeout = 30000 // 30 seconds
  private readonly userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

  constructor() {
    // Initialize browser lazily
  }

  private async initializeBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: true,
        args: [
          '--disable-blink-features=AutomationControlled',
          '--disable-features=VizDisplayCompositor',
          '--disable-dev-shm-usage',
          '--no-sandbox',
          '--disable-setuid-sandbox'
        ]
      })
    }
    return this.browser
  }

  async scrapeWebsite(url: string): Promise<ScrapedContent> {
    console.log('[AdvancedWebScraper] Starting scrape for:', url)
    const startTime = Date.now()

    try {
      const browser = await this.initializeBrowser()
      const page = await browser.newPage()

      // Set realistic browser context
      await page.setExtraHTTPHeaders({
        'User-Agent': this.userAgent
      })
      await page.setViewportSize({ width: 1920, height: 1080 })

      // Navigate to page with timeout
      const response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: this.timeout
      })

      if (!response || !response.ok()) {
        throw new Error(`Failed to load page: ${response?.status()} ${response?.statusText()}`)
      }

      // Wait for page to stabilize
      await page.waitForTimeout(2000)

      // Get page content
      const html = await page.content()
      const loadTime = Date.now() - startTime

      // Close page
      await page.close()

      // Parse with Cheerio for detailed analysis
      const $ = cheerio.load(html) as cheerio.CheerioAPI

      // Extract comprehensive data
      const scrapedContent: ScrapedContent = {
        url,
        title: this.extractTitle($),
        description: this.extractDescription($),
        metaTags: this.extractMetaTags($),
        structuredData: this.extractStructuredData($),
        headings: this.extractHeadings($),
        content: this.extractContent($),
        features: this.extractFeatures($),
        callsToAction: this.extractCallsToAction($),
        businessType: this.inferBusinessType($),
        industry: this.inferIndustry($),
        targetAudience: this.inferTargetAudience($),
        conversionElements: this.extractConversionElements($),
        technicalInfo: {
          frameworks: this.detectFrameworks($),
          technologies: this.detectTechnologies($),
          performance: {
            loadTime,
            pageSize: html.length
          }
        },
        accessibility: this.analyzeAccessibility($),
        seoAnalysis: this.analyzeSEO($)
      }

      console.log('[AdvancedWebScraper] Scrape completed:', {
        url,
        loadTime,
        businessType: scrapedContent.businessType,
        industry: scrapedContent.industry,
        features: scrapedContent.features.length,
        ctas: scrapedContent.callsToAction.length
      })

      return scrapedContent

    } catch (error) {
      console.error('[AdvancedWebScraper] Error scraping website:', error)
      throw new Error(`Failed to scrape website: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private extractTitle($: cheerio.CheerioAPI): string {
    return $('title').text().trim() || 
           $('h1').first().text().trim() ||
           $('meta[property="og:title"]').attr('content') || 
           'Untitled Page'
  }

  private extractDescription($: cheerio.CheerioAPI): string {
    return $('meta[name="description"]').attr('content') ||
           $('meta[property="og:description"]').attr('content') ||
           $('p').first().text().trim().substring(0, 160) ||
           'No description available'
  }

  private extractMetaTags($: cheerio.CheerioAPI) {
    return {
      keywords: $('meta[name="keywords"]').attr('content'),
      author: $('meta[name="author"]').attr('content'),
      robots: $('meta[name="robots"]').attr('content'),
      viewport: $('meta[name="viewport"]').attr('content'),
      ogTitle: $('meta[property="og:title"]').attr('content'),
      ogDescription: $('meta[property="og:description"]').attr('content'),
      ogImage: $('meta[property="og:image"]').attr('content'),
      ogType: $('meta[property="og:type"]').attr('content'),
      twitterCard: $('meta[name="twitter:card"]').attr('content'),
      twitterTitle: $('meta[name="twitter:title"]').attr('content'),
      twitterDescription: $('meta[name="twitter:description"]').attr('content'),
      twitterImage: $('meta[name="twitter:image"]').attr('content')
    }
  }

  private extractStructuredData($: cheerio.CheerioAPI): any[] {
    const structuredData: any[] = []

    $('script[type="application/ld+json"]').each((_, element) => {
      try {
        const data = JSON.parse($(element).html() || '{}')
        structuredData.push(data)
      } catch (error) {
        console.warn('[AdvancedWebScraper] Failed to parse structured data:', error)
      }
    })

    return structuredData
  }

  private extractHeadings($: cheerio.CheerioAPI) {
    return {
      h1: $('h1').map((_, el) => $(el).text().trim()).get().filter(Boolean),
      h2: $('h2').map((_, el) => $(el).text().trim()).get().filter(Boolean),
      h3: $('h3').map((_, el) => $(el).text().trim()).get().filter(Boolean)
    }
  }

  private extractContent($: cheerio.CheerioAPI) {
    return {
      paragraphs: $('p').map((_, el) => $(el).text().trim()).get().filter(Boolean),
      navigation: $('nav a, .nav a, .navigation a, [role="navigation"] a')
        .map((_, el) => $(el).text().trim()).get().filter(Boolean),
      buttons: $('button, .button, .btn, input[type="submit"]')
        .map((_, el) => $(el).text().trim() || $(el).attr('value')).get().filter(Boolean),
      forms: $('form').map((_, el) => $(el).find('input[name], select[name], textarea[name]')
        .map((_, field) => $(field).attr('name')).get().join(', ')).get().filter(Boolean),
      links: $('a').map((_, el) => $(el).text().trim()).get().filter(Boolean)
    }
  }

  private extractFeatures($: cheerio.CheerioAPI): string[] {
    const features: string[] = []
    
    // Look for feature lists
    $('ul li, ol li, .features li, .feature-list li, [class*="feature"] li').each((_, element) => {
      const text = $(element).text().trim()
      if (text && text.length < 100) {
        features.push(text)
      }
    })

    // Look for feature headings
    $('h2, h3, h4').each((_, element) => {
      const text = $(element).text().trim()
      if (text && (text.toLowerCase().includes('feature') || 
                   text.toLowerCase().includes('benefit') ||
                   text.toLowerCase().includes('capability'))) {
        features.push(text)
      }
    })

    return features.slice(0, 10) // Limit to top 10 features
  }

  private extractCallsToAction($: cheerio.CheerioAPI): string[] {
    const ctas: string[] = []
    
    // Common CTA selectors
    const ctaSelectors = [
      'button', '.btn', '.button', '.cta',
      'a[href*="signup"]', 'a[href*="register"]', 'a[href*="join"]',
      'a[href*="try"]', 'a[href*="start"]', 'a[href*="buy"]',
      'a[href*="purchase"]', 'a[href*="order"]', 'a[href*="contact"]',
      'input[type="submit"]', '[role="button"]'
    ]

    ctaSelectors.forEach(selector => {
      $(selector).each((_, element) => {
        const text = $(element).text().trim() || $(element).attr('value')
        if (text && text.length < 50 && text.length > 2) {
          ctas.push(text)
        }
      })
    })

    return Array.from(new Set(ctas)).slice(0, 8) // Remove duplicates, limit to 8
  }

  private inferBusinessType($: cheerio.CheerioAPI): string {
    const content = $.html().toLowerCase()
    const title = $('title').text().toLowerCase()
    
    if (content.includes('ecommerce') || content.includes('shop') || content.includes('cart') || 
        content.includes('product') || content.includes('buy now')) {
      return 'E-commerce'
    }
    
    if (content.includes('saas') || content.includes('software') || content.includes('api') ||
        content.includes('dashboard') || content.includes('platform')) {
      return 'SaaS/Technology'
    }
    
    if (content.includes('agency') || content.includes('services') || content.includes('consulting')) {
      return 'Service Provider'
    }
    
    if (content.includes('blog') || content.includes('article') || content.includes('news')) {
      return 'Content/Media'
    }
    
    if (content.includes('course') || content.includes('learn') || content.includes('training') ||
        content.includes('education')) {
      return 'Education'
    }

    return 'Business'
  }

  private inferIndustry($: cheerio.CheerioAPI): string {
    const content = $.html().toLowerCase()
    
    const industries = {
      'Healthcare': ['health', 'medical', 'hospital', 'patient', 'doctor', 'clinic'],
      'Finance': ['finance', 'bank', 'investment', 'trading', 'loan', 'credit'],
      'Technology': ['tech', 'software', 'ai', 'ml', 'cloud', 'api', 'development'],
      'E-commerce': ['shop', 'store', 'retail', 'product', 'cart', 'checkout'],
      'Education': ['education', 'school', 'university', 'course', 'learning', 'student'],
      'Real Estate': ['real estate', 'property', 'home', 'house', 'apartment', 'rent'],
      'Travel': ['travel', 'hotel', 'flight', 'booking', 'vacation', 'tourism'],
      'Food': ['restaurant', 'food', 'recipe', 'cooking', 'delivery', 'menu'],
      'Arts': ['art', 'gallery', 'museum', 'creative', 'design', 'artist'],
      'Marketing': ['marketing', 'advertising', 'seo', 'social media', 'campaign']
    }

    for (const [industry, keywords] of Object.entries(industries)) {
      if (keywords.some(keyword => content.includes(keyword))) {
        return industry
      }
    }

    return 'General Business'
  }

  private inferTargetAudience($: cheerio.CheerioAPI): string[] {
    const content = $.html().toLowerCase()
    const audiences: string[] = []

    const audienceKeywords = {
      'Small Businesses': ['small business', 'startup', 'entrepreneur', 'freelancer'],
      'Enterprise': ['enterprise', 'corporation', 'large business', 'fortune'],
      'Developers': ['developer', 'programmer', 'engineer', 'coder', 'api'],
      'Marketers': ['marketer', 'marketing', 'seo', 'campaign', 'advertising'],
      'Designers': ['designer', 'design', 'creative', 'ui', 'ux'],
      'Students': ['student', 'university', 'college', 'education'],
      'Consumers': ['consumer', 'customer', 'user', 'individual'],
      'Professionals': ['professional', 'business', 'corporate', 'industry']
    }

    for (const [audience, keywords] of Object.entries(audienceKeywords)) {
      if (keywords.some(keyword => content.includes(keyword))) {
        audiences.push(audience)
      }
    }

    return audiences.length > 0 ? audiences : ['General Audience']
  }

  private extractConversionElements($: cheerio.CheerioAPI) {
    return {
      pricing: $('[class*="price"], [class*="cost"], [class*="plan"]')
        .map((_, el) => $(el).text().trim()).get().filter(Boolean).slice(0, 5),
      testimonials: $('[class*="testimonial"], [class*="review"], [class*="quote"]')
        .map((_, el) => $(el).text().trim()).get().filter(Boolean).slice(0, 3),
      features: this.extractFeatures($).slice(0, 8),
      benefits: $('[class*="benefit"], [class*="advantage"]')
        .map((_, el) => $(el).text().trim()).get().filter(Boolean).slice(0, 5)
    }
  }

  private detectFrameworks($: cheerio.CheerioAPI): string[] {
    const frameworks: string[] = []
    const content = $.html()

    const frameworkIndicators = {
      'React': ['react', '_next', '__next'],
      'Vue': ['vue', 'nuxt'],
      'Angular': ['ng-', 'angular'],
      'WordPress': ['wp-content', 'wordpress'],
      'Shopify': ['shopify', 'shop.js'],
      'Webflow': ['webflow'],
      'Squarespace': ['squarespace'],
      'Wix': ['wix.com']
    }

    for (const [framework, indicators] of Object.entries(frameworkIndicators)) {
      if (indicators.some(indicator => content.toLowerCase().includes(indicator))) {
        frameworks.push(framework)
      }
    }

    return frameworks
  }

  private detectTechnologies($: cheerio.CheerioAPI): string[] {
    const technologies: string[] = []
    const scripts = $('script[src]').map((_, el) => $(el).attr('src')).get()
    const content = $.html().toLowerCase()

    const techIndicators = {
      'Google Analytics': ['google-analytics', 'gtag', 'ga.js'],
      'Google Tag Manager': ['googletagmanager'],
      'Facebook Pixel': ['fbevents.js', 'facebook.net'],
      'Stripe': ['stripe.com', 'stripe.js'],
      'PayPal': ['paypal'],
      'Intercom': ['intercom'],
      'HubSpot': ['hubspot'],
      'Mailchimp': ['mailchimp'],
      'Cloudflare': ['cloudflare'],
      'AWS': ['amazonaws.com'],
      'Vercel': ['vercel']
    }

    for (const [tech, indicators] of Object.entries(techIndicators)) {
      if (indicators.some(indicator => 
        scripts.some(src => src?.includes(indicator)) || content.includes(indicator)
      )) {
        technologies.push(tech)
      }
    }

    return technologies
  }

  private analyzeAccessibility($: cheerio.CheerioAPI) {
    return {
      altTexts: $('img[alt]').length > 0,
      headingStructure: $('h1').length === 1 && $('h2').length > 0,
      skipLinks: $('a[href^="#skip"], a[href^="#main"]').length > 0,
      ariaLabels: $('[aria-label], [aria-labelledby], [role]').length > 0
    }
  }

  private analyzeSEO($: cheerio.CheerioAPI) {
    const title = $('title').text()
    const metaDescription = $('meta[name="description"]').attr('content') || ''
    
    return {
      titleLength: title.length,
      metaDescriptionLength: metaDescription.length,
      hasH1: $('h1').length > 0,
      imageAltTags: $('img[alt]').length,
      internalLinks: $('a[href^="/"], a[href^="./"], a[href^="../"]').length,
      externalLinks: $('a[href^="http"]:not([href*="' + new URL($('link[rel="canonical"]').attr('href') || 'https://example.com').hostname + '"])').length
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
    }
  }

  // Static method for one-off scraping
  static async scrape(url: string): Promise<ScrapedContent> {
    const scraper = new AdvancedWebScraper()
    try {
      return await scraper.scrapeWebsite(url)
    } finally {
      await scraper.close()
    }
  }
}