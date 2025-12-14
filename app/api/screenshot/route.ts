import { NextRequest, NextResponse } from 'next/server'
import { getScreenshotService } from '@/lib/screenshot-service'

// Use Node.js runtime for Playwright
export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const url = searchParams.get('url')
  
  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 })
  }
  
  try {
    // Validate URL
    const validUrl = new URL(url)
    
    // Get screenshot service
    const screenshotService = getScreenshotService()
    
    // Capture screenshot
    const screenshot = await screenshotService.captureScreenshot(validUrl.href)
    
    if (screenshot) {
      // Return the image directly
      return new NextResponse(screenshot, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=3600' // Cache for 1 hour
        }
      })
    } else {
      // Fallback to placeholder if screenshot fails
      return createPlaceholderResponse(url)
    }
  } catch (error) {
    console.error('Screenshot API error:', error)
    // Return placeholder on error
    return createPlaceholderResponse(url)
  }
}

function createPlaceholderResponse(url: string) {
  // Create a simple SVG placeholder
  const svgPlaceholder = `
    <svg width="630" height="442" xmlns="http://www.w3.org/2000/svg">
      <rect width="630" height="442" fill="#1a1a1a"/>
      <rect x="20" y="20" width="590" height="402" fill="#2a2a2a" rx="8"/>
      <text x="50%" y="40%" text-anchor="middle" fill="#666666" font-size="16" font-family="system-ui">
        ${url}
      </text>
      <text x="50%" y="55%" text-anchor="middle" fill="#555555" font-size="14" font-family="system-ui">
        Loading website preview...
      </text>
      <circle cx="315" cy="280" r="20" fill="none" stroke="#444444" stroke-width="3">
        <animate attributeName="stroke-dasharray" values="0 126;126 126" dur="1.5s" repeatCount="indefinite"/>
        <animate attributeName="stroke-dashoffset" values="0;-126" dur="1.5s" repeatCount="indefinite"/>
      </circle>
    </svg>
  `
  
  return new NextResponse(svgPlaceholder, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'no-cache'
    }
  })
}