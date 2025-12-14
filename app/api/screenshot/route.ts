import { NextRequest, NextResponse } from 'next/server'
import { screenshotCache } from '@/lib/screenshot-cache'

// Use edge runtime for better performance
export const runtime = 'edge'

// Screenshotone API configuration
const SCREENSHOT_API_KEY = process.env.SCREENSHOTONE_API_KEY || 'demo'
const SCREENSHOT_API_BASE = 'https://api.screenshotone.com/take'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const url = searchParams.get('url')
  
  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 })
  }
  
  try {
    // Validate URL
    const validUrl = new URL(url)
    const cleanUrl = validUrl.href
    
    // Check cache first
    const cached = screenshotCache.get(cleanUrl)
    if (cached) {
      console.log('Screenshot cache hit for:', cleanUrl)
      return new NextResponse(cached, {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
          'X-Cache': 'HIT'
        }
      })
    }
    
    // Build Screenshotone API URL with optimized parameters
    const screenshotUrl = new URL(SCREENSHOT_API_BASE)
    screenshotUrl.searchParams.set('access_key', SCREENSHOT_API_KEY)
    screenshotUrl.searchParams.set('url', cleanUrl)
    screenshotUrl.searchParams.set('viewport_width', '1280')
    screenshotUrl.searchParams.set('viewport_height', '720')
    screenshotUrl.searchParams.set('device_scale_factor', '1')
    screenshotUrl.searchParams.set('format', 'jpg')
    screenshotUrl.searchParams.set('image_quality', '80') // Reduce quality for faster loading
    screenshotUrl.searchParams.set('cache', 'true')
    screenshotUrl.searchParams.set('cache_ttl', '86400') // 24 hours
    screenshotUrl.searchParams.set('block_cookie_banners', 'true')
    screenshotUrl.searchParams.set('block_ads', 'true')
    screenshotUrl.searchParams.set('wait_until', 'domcontentloaded') // Faster than networkidle
    screenshotUrl.searchParams.set('timeout', '10') // 10 second timeout
    
    // Fetch screenshot with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000) // 8 second timeout
    
    try {
      const response = await fetch(screenshotUrl.toString(), {
        signal: controller.signal,
        headers: {
          'Accept': 'image/jpeg'
        }
      })
      
      clearTimeout(timeoutId)
      
      if (!response.ok) {
        console.error('Screenshot API error:', response.status, response.statusText)
        return createPlaceholderResponse(url)
      }
      
      // Get the image data
      const imageData = await response.arrayBuffer()
      
      // Cache the result
      screenshotCache.set(cleanUrl, imageData)
      
      return new NextResponse(imageData, {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
          'X-Cache': 'MISS'
        }
      })
    } catch (fetchError) {
      clearTimeout(timeoutId)
      if ((fetchError as Error).name === 'AbortError') {
        console.error('Screenshot request timed out')
      } else {
        console.error('Screenshot fetch error:', fetchError)
      }
      return createPlaceholderResponse(url)
    }
  } catch (error) {
    console.error('Screenshot API error:', error)
    return createPlaceholderResponse(url)
  }
}

function createPlaceholderResponse(url: string) {
  // Create a lightweight blurred placeholder that matches the screenshot dimensions
  const svgPlaceholder = `
    <svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="blur">
          <feGaussianBlur in="SourceGraphic" stdDeviation="20"/>
        </filter>
      </defs>
      <rect width="1280" height="720" fill="#1a1a1a"/>
      <rect x="40" y="40" width="1200" height="640" fill="#2a2a2a" rx="8" filter="url(#blur)"/>
      <rect x="40" y="40" width="1200" height="80" fill="#3a3a3a" rx="8" filter="url(#blur)"/>
    </svg>
  `
  
  return new NextResponse(svgPlaceholder, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=300' // Cache placeholder for 5 minutes
    }
  })
}