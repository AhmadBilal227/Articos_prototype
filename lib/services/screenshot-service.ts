import { chromium, Browser } from 'playwright'

let browser: Browser | null = null

export async function getBrowser(): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
  }
  return browser
}

export async function closeBrowser() {
  if (browser) {
    await browser.close()
    browser = null
  }
}

export interface ScreenshotOptions {
  url: string
  width?: number
  height?: number
  fullPage?: boolean
}

export async function captureScreenshot(options: ScreenshotOptions): Promise<Buffer> {
  const { url, width = 1280, height = 800, fullPage = true } = options
  
  try {
    const browser = await getBrowser()
    const page = await browser.newPage({
      viewport: { width, height }
    })
    
    // Set user agent to avoid bot detection
    await page.setExtraHTTPHeaders({
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    })
    
    // Navigate to the page - don't wait for all resources
    await page.goto(url, {
      waitUntil: 'domcontentloaded', // Much faster than networkidle
      timeout: 10000 // 10 seconds max
    })
    
    // Very brief wait for critical content
    await page.waitForTimeout(500)
    
    // Capture screenshot
    const screenshot = await page.screenshot({
      fullPage,
      type: 'png'
    })
    
    await page.close()
    
    return screenshot
  } catch (error) {
    console.error('[Screenshot Service] Error capturing screenshot:', error)
    throw new Error(`Failed to capture screenshot: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

// Cleanup on process exit
process.on('exit', () => {
  closeBrowser()
})

process.on('SIGINT', () => {
  closeBrowser()
  process.exit(0)
})

process.on('SIGTERM', () => {
  closeBrowser()
  process.exit(0)
})