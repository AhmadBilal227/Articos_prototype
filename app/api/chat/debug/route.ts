import { NextRequest, NextResponse } from 'next/server'
import { PersonaPipelineLogger } from '@/lib/agents/persona-pipeline-logger'

// Global logger store (in production, use Redis or database)
const loggerStore = new Map<string, PersonaPipelineLogger>()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId') || 'default'
    const action = searchParams.get('action') || 'status'

    const logger = loggerStore.get(sessionId)
    
    if (!logger) {
      return NextResponse.json({
        error: 'No debug information available for this session',
        sessionId,
        availableSessions: Array.from(loggerStore.keys())
      }, { status: 404 })
    }

    switch (action) {
      case 'status':
        return NextResponse.json({
          sessionId,
          status: logger.getPipelineStatus(),
          timestamp: Date.now()
        })
        
      case 'detailed':
        return NextResponse.json({
          sessionId,
          detailed: logger.getDetailedLog(),
          timestamp: Date.now()
        })
        
      case 'export':
        return NextResponse.json({
          sessionId,
          export: logger.exportEvents(),
          timestamp: Date.now()
        })
        
      case 'clear':
        logger.clearEvents()
        return NextResponse.json({
          sessionId,
          message: 'Events cleared successfully',
          timestamp: Date.now()
        })
        
      default:
        return NextResponse.json({
          error: 'Invalid action',
          validActions: ['status', 'detailed', 'export', 'clear']
        }, { status: 400 })
    }
  } catch (error) {
    console.error('[Debug API] Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { sessionId, message } = await request.json()
    
    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    }

    // Create or get logger for this session
    let logger = loggerStore.get(sessionId)
    if (!logger) {
      logger = new PersonaPipelineLogger(sessionId)
      loggerStore.set(sessionId, logger)
    }

    // Log test message if provided
    if (message) {
      logger.logDebugInfo('debug_api', 'Manual debug message', { message })
    }

    return NextResponse.json({
      sessionId,
      message: 'Debug session initialized',
      status: logger.getPipelineStatus(),
      timestamp: Date.now()
    })
  } catch (error) {
    console.error('[Debug API] Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

// Health check endpoint
export async function HEAD() {
  return new NextResponse(null, { 
    status: 200,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    }
  })
}

// Store logger instances for debugging (would use Redis/DB in production)
export function storeLogger(sessionId: string, logger: PersonaPipelineLogger) {
  loggerStore.set(sessionId, logger)
  
  // Cleanup old sessions (keep only last 10)
  if (loggerStore.size > 10) {
    const oldestKey = loggerStore.keys().next().value
    if (oldestKey) {
      loggerStore.delete(oldestKey)
    }
  }
}