import { NextRequest, NextResponse } from 'next/server'
import { chromium } from 'playwright-core'

export const runtime = 'nodejs'
export const maxDuration = 180 // 3 minute timeout

const OPENAI_API_BASE = 'https://api.openai.com/v1'

export async function POST(request: NextRequest) {
  try {
    const { input, imageData } = await request.json()
    
    if (!input && !imageData) {
      return NextResponse.json({ error: 'Input required' }, { status: 400 })
    }
    
    console.log('[AI Personas] Processing:', input || 'image upload')
    
    // Generate personas using OpenAI Responses API
    const result = await generatePersonas(input, imageData)
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('[AI Personas] Error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Failed to generate personas'
    }, { status: 500 })
  }
}

async function generatePersonas(input?: string, imageData?: string) {
  const isUrl = input && (input.includes('http') || input.includes('.com'))
  
  // Run screenshot capture and OpenAI API in parallel for better performance
  const tasks: Promise<any>[] = []
  
  // Task 1: Capture screenshot if URL
  let screenshotPromise: Promise<string | null> = Promise.resolve(null)
  if (isUrl && input) {
    screenshotPromise = captureScreenshot(input).catch((error) => {
      console.error('[AI Personas] Screenshot failed:', error)
      return null
    })
    tasks.push(screenshotPromise)
  }
  
  const prompt = `You are an expert at analyzing businesses and creating detailed user personas.

${imageData ? 'Based on this landing page screenshot,' : `Analyze the website: ${input}`}

${isUrl ? `Use web search to quickly research the website ${input} - focus on understanding their core business, target market, and value proposition. Search for key information about their customers and industry positioning.

Based on your research, ` : ''}Create 6 detailed, specific personas for this business.

IMPORTANT: Return ONLY a JSON array of persona objects, no additional text.

For each persona, provide:
- role: Specific job title (not generic)
- description: Background, company context, daily responsibilities (3-4 sentences)
- relevance: Why they need this specific product/service
- summary: What they do + needs (2 sentences)
- goals: 4 specific professional goals
- painPoints: 4 specific challenges they face
- useCases: 4 specific ways they'd use this product
- preSelected: true for primary personas, false for secondary
- priority: "primary" or "secondary"
- companySize: "startup", "smb", "mid-market", or "enterprise"

Return as JSON array of persona objects.`

  console.log(`[AI Personas] Calling OpenAI API with model: gpt-5.2, web_search: ${isUrl}`)
  console.log(`[AI Personas] API Key present: ${!!process.env.OPENAI_API_KEY}`)
  const openaiStart = Date.now()
  
  // Run OpenAI call and screenshot in parallel
  const [response, screenshotBase64] = await Promise.all([
    fetch(`${OPENAI_API_BASE}/responses`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-5.2',
        input: prompt,
        tools: isUrl ? [{ type: 'web_search' }] : [],
        reasoning: { effort: 'low' }, // Use low for faster responses
        text: { verbosity: 'medium' } // Medium verbosity for complete personas
      }),
      signal: AbortSignal.timeout(120000) // 2 minute timeout
    }).catch(error => {
      console.error('[AI Personas] Fetch error details:', error)
      throw error
    }),
    screenshotPromise
  ])
  
  console.log(`[AI Personas] OpenAI API responded in ${Date.now() - openaiStart}ms`)
  
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`OpenAI API error: ${response.status} - ${errorText}`)
  }
  
  const data = await response.json()
  console.log('[AI Personas] API Response structure:', JSON.stringify(data, null, 2).substring(0, 300))
  
  // Extract personas from response
  let personas = []
  
  // The response has output_text property according to the docs
  let textContent = ''
  
  // Try SDK convenience property first
  if (data.output_text) {
    textContent = data.output_text
  } else if (data.output && Array.isArray(data.output)) {
    // Iterate through output array to find text content
    for (const outputItem of data.output) {
      if (outputItem.type === 'message' && outputItem.content) {
        for (const contentItem of outputItem.content) {
          if (contentItem.type === 'output_text') {
            textContent += contentItem.text || ''
          }
        }
      }
    }
  }
  
  if (textContent) {
    try {
      // Try to parse as JSON
      personas = JSON.parse(textContent)
      if (!Array.isArray(personas)) {
        // If it's an object with personas property
        personas = personas.personas || []
      }
    } catch (e) {
      // Extract JSON from text
      const jsonMatch = textContent.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        try {
          personas = JSON.parse(jsonMatch[0])
        } catch (e2) {
          console.error('Failed to parse personas:', e2)
        }
      }
    }
  }
  
  // Extract context from the response if available
  let websiteContext = ''
  let landingPageSummary = ''
  
  // Check if the response contains search results or context
  if (data.output && Array.isArray(data.output)) {
    for (const outputItem of data.output) {
      if (outputItem.type === 'tool_use' && outputItem.tool_name === 'web_search') {
        // Tool was used - context is embedded in the response
        console.log('[AI Personas] Web search was performed')
      }
    }
  }
  
  // If web search was used, the model should have gathered context
  // Extract a summary from the personas themselves
  if (personas.length > 0 && isUrl) {
    // Create a summary based on the personas generated
    const industries = new Set()
    const roles = personas.map(p => p.role)
    
    // Try to infer industry from persona roles
    if (roles.some(r => r.toLowerCase().includes('travel') || r.toLowerCase().includes('host'))) {
      industries.add('Travel & Hospitality')
    }
    if (roles.some(r => r.toLowerCase().includes('developer') || r.toLowerCase().includes('engineer'))) {
      industries.add('Technology')
    }
    if (roles.some(r => r.toLowerCase().includes('health') || r.toLowerCase().includes('medical'))) {
      industries.add('Healthcare')
    }
    
    websiteContext = Array.from(industries).join(', ') || 'General Business'
    landingPageSummary = `Platform serving ${personas.filter(p => p.preSelected).map(p => p.role).join(', ')} and other professionals.`
  }
  
  // Add attributes to each persona
  const personasWithAttributes = personas.map((persona, index) => ({
    ...persona,
    id: `persona-${index}`,
    attributes: [
      {
        id: 'name',
        name: 'Full Name',
        value: getPersonaName(index),
        isCore: true,
        selected: true
      },
      {
        id: 'age',
        name: 'Age Range',
        value: getAgeRange(persona.role),
        isCore: true,
        selected: true
      },
      {
        id: 'experience',
        name: 'Years of Experience',
        value: getExperience(persona.role),
        isCore: true,
        selected: true
      },
      {
        id: 'location',
        name: 'Location',
        value: getLocation(index),
        isCore: false,
        selected: true
      },
      {
        id: 'company_size',
        name: 'Company Size',
        value: persona.companySize || 'SMB',
        isCore: false,
        selected: true
      },
      {
        id: 'budget',
        name: 'Budget Authority',
        value: getBudgetAuthority(persona.role),
        isCore: false,
        selected: true
      },
      {
        id: 'tools',
        name: 'Tools Used',
        value: 'Slack, Jira, Google Workspace',
        isCore: false,
        selected: true
      },
      {
        id: 'goals',
        name: 'Primary Goals',
        value: persona.goals?.slice(0, 3).join(' • ') || 'Professional growth',
        isCore: false,
        selected: true
      }
    ]
  }))
  
  return {
    success: true,
    personas: personasWithAttributes,
    metadata: {
      model: 'gpt-5.2',
      timestamp: new Date().toISOString(),
      screenshot: screenshotBase64 ? {
        url: input || '',
        screenshotUrl: screenshotBase64,
        timestamp: new Date().toISOString()
      } : undefined,
      landingPageSummary,
      context: websiteContext,
      industry: websiteContext
    }
  }
}

// Helper functions for attributes
function getPersonaName(index: number): string {
  const names = [
    'Sarah Chen', 'Michael Rodriguez', 'Emma Thompson', 'David Kim',
    'Lisa Martinez', 'Alex Johnson', 'Maria Garcia', 'James Wilson'
  ]
  return names[index % names.length]
}

// Capture screenshot using Playwright
async function captureScreenshot(url: string): Promise<string | null> {
  console.log('[Playwright] Starting screenshot capture for:', url)
  const startTime = Date.now()
  let browser = null
  
  try {
    // Ensure URL has protocol
    const fullUrl = url.includes('://') ? url : `https://${url}`
    
    // Launch browser with minimal resources
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--no-zygote',
        '--single-process'
      ]
    })
    
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      ignoreHTTPSErrors: true
    })
    
    const page = await context.newPage()
    
    // Block unnecessary resources for faster loading
    await page.route('**/*.{png,jpg,jpeg,gif,svg,mp4,avi,flv,mov,wmv,webm}', route => route.abort())
    await page.route('**/{analytics,google-analytics,doubleclick,facebook,twitter}**', route => route.abort())
    
    // Navigate to the page
    console.log('[Playwright] Navigating to:', fullUrl)
    await page.goto(fullUrl, { 
      waitUntil: 'domcontentloaded',
      timeout: 15000 
    })
    
    // Wait a short time for critical content
    await page.waitForTimeout(500)
    
    // Take screenshot
    const screenshotBuffer = await page.screenshot({
      type: 'jpeg',
      quality: 70, // Lower quality for faster processing
      fullPage: false // Only visible viewport
    })
    
    // Convert screenshot to base64
    const screenshotBase64 = `data:image/jpeg;base64,${screenshotBuffer.toString('base64')}`
    
    await browser.close()
    
    console.log(`[Playwright] Screenshot captured successfully in ${Date.now() - startTime}ms`)
    return screenshotBase64
    
  } catch (error) {
    console.error('[Playwright] Error:', error)
    if (browser) {
      await browser.close()
    }
    return null
  }
}

function getAgeRange(role: string): string {
  const lowerRole = role?.toLowerCase() || ''
  if (lowerRole.includes('senior') || lowerRole.includes('director') || lowerRole.includes('vp')) {
    return '35-50'
  } else if (lowerRole.includes('junior') || lowerRole.includes('entry')) {
    return '22-30'
  } else if (lowerRole.includes('manager') || lowerRole.includes('lead')) {
    return '30-45'
  }
  return '28-40'
}

function getExperience(role: string): string {
  const lowerRole = role?.toLowerCase() || ''
  if (lowerRole.includes('senior') || lowerRole.includes('director') || lowerRole.includes('vp')) {
    return '10+ years'
  } else if (lowerRole.includes('junior') || lowerRole.includes('entry')) {
    return '0-3 years'
  } else if (lowerRole.includes('manager') || lowerRole.includes('lead')) {
    return '5-10 years'
  }
  return '3-7 years'
}

function getLocation(index: number): string {
  const locations = [
    'San Francisco, CA', 'New York, NY', 'Austin, TX', 'Seattle, WA',
    'Chicago, IL', 'Boston, MA', 'Denver, CO', 'Remote'
  ]
  return locations[index % locations.length]
}

function getBudgetAuthority(role: string): string {
  const lowerRole = role?.toLowerCase() || ''
  if (lowerRole.includes('director') || lowerRole.includes('vp') || lowerRole.includes('head')) {
    return '$100K-$500K'
  } else if (lowerRole.includes('manager')) {
    return '$50K-$100K'
  } else if (lowerRole.includes('senior')) {
    return '$10K-$50K'
  }
  return 'Influencer'
}