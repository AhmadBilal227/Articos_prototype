import { chromium, Browser, BrowserContext } from 'playwright'

export class ScreenshotService {
  private browser: Browser | null = null
  private context: BrowserContext | null = null

  async initialize() {
    if (!this.browser) {
      // Launch browser in headless mode
      this.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      })
      this.context = await this.browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1.5, // Balance between quality and performance
      })
    }
  }

  async captureScreenshot(url: string): Promise<Buffer | null> {
    try {
      await this.initialize()
      
      if (!this.context) {
        throw new Error('Browser context not initialized')
      }

      const page = await this.context.newPage()
      
      try {
        // Set additional headers to avoid bot detection
        await page.setExtraHTTPHeaders({
          'Accept-Language': 'en-US,en;q=0.9'
        })

        // Navigate to the URL with timeout
        await page.goto(url, {
          waitUntil: 'networkidle',
          timeout: 30000
        })

        // Wait a bit for any animations or lazy-loaded content
        await page.waitForTimeout(2000)

        // Hide cookie banners and popups if they exist
        await page.evaluate(() => {
          // Common cookie banner selectors
          const selectors = [
            '[class*="cookie"]',
            '[id*="cookie"]',
            '[class*="consent"]',
            '[id*="consent"]',
            '.gdpr',
            '#gdpr'
          ]
          
          selectors.forEach(selector => {
            const elements = document.querySelectorAll(selector)
            elements.forEach(el => {
              if (el instanceof HTMLElement) {
                el.style.display = 'none'
              }
            })
          })
        }).catch(() => {}) // Ignore errors

        // Take screenshot with proper dimensions
        const screenshot = await page.screenshot({
          type: 'png',
          clip: {
            x: 0,
            y: 0,
            width: 1440,
            height: 810
          }
        })

        return screenshot
      } finally {
        await page.close()
      }
    } catch (error) {
      console.error('Screenshot capture error:', error)
      return null
    }
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
      this.context = null
    }
  }
}

// Create singleton instance
let screenshotService: ScreenshotService | null = null

export function getScreenshotService(): ScreenshotService {
  if (!screenshotService) {
    screenshotService = new ScreenshotService()
  }
  return screenshotService
}