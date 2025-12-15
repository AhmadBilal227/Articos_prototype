import { NextRequest, NextResponse } from 'next/server'
import { adaptNewAPIResponse } from '@/lib/adapters/api-response-adapter'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const { message, sessionId, state } = await request.json()
    console.log('[Agentic] Received request:', { message, sessionId, hasState: !!state })
    
    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }
    
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }
    
    // Check if message is an image data URL
    const isImageUpload = message.startsWith('data:image/')
    
    console.log('[Agentic] Using AI personas endpoint')
    
    // Use the single file AI personas implementation
    const baseUrl = new URL(request.url).origin
    const personasResponse = await fetch(`${baseUrl}/api/ai-personas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: isImageUpload ? null : message,
        imageData: isImageUpload ? message : null
      })
    })
    
    if (!personasResponse.ok) {
      throw new Error(`Failed to generate personas: ${personasResponse.status}`)
    }
    
    const aiData = await personasResponse.json()
    
    // Adapt the response to match existing UI expectations
    const adaptedResponse = await adaptNewAPIResponse(aiData, message, state)
    
    const duration = Date.now() - startTime
    console.log('[Agentic] Response complete in', duration, 'ms')
    
    return NextResponse.json(adaptedResponse)
    
  } catch (error) {
    console.error('[Agentic] Error:', error)
    
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'An error occurred',
      duration: Date.now() - startTime
    }, { status: 500 })
  }
}

