// Session storage service using in-memory storage with TTL
// In production, this should be replaced with Redis or a database

import { ConversationState } from '@/lib/agents/orchestrator'

interface SessionData {
  state: ConversationState
  createdAt: number
  lastAccessed: number
  ttl: number // Time to live in milliseconds
}

export class SessionStorage {
  private sessions: Map<string, SessionData>
  private cleanupInterval: NodeJS.Timeout | null = null
  private readonly defaultTTL = 2 * 60 * 60 * 1000 // 2 hours
  private readonly maxSessions = 1000 // Prevent unbounded growth
  private readonly cleanupIntervalMs = 5 * 60 * 1000 // 5 minutes

  constructor() {
    this.sessions = new Map()
    this.startCleanup()
  }

  // Start periodic cleanup of expired sessions
  private startCleanup() {
    this.cleanupInterval = setInterval(() => {
      this.cleanup()
    }, this.cleanupIntervalMs)
  }

  // Stop cleanup (for graceful shutdown)
  public stopCleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = null
    }
  }

  // Clean up expired sessions
  private cleanup() {
    const now = Date.now()
    const keysToDelete: string[] = []

    for (const [key, session] of this.sessions.entries()) {
      if (now - session.lastAccessed > session.ttl) {
        keysToDelete.push(key)
      }
    }

    keysToDelete.forEach(key => this.sessions.delete(key))
    
    // If we still have too many sessions, remove oldest ones
    if (this.sessions.size > this.maxSessions) {
      const sortedSessions = Array.from(this.sessions.entries())
        .sort((a, b) => a[1].lastAccessed - b[1].lastAccessed)
      
      const toRemove = sortedSessions.slice(0, this.sessions.size - this.maxSessions)
      toRemove.forEach(([key]) => this.sessions.delete(key))
    }
  }

  // Get session state
  public getSession(sessionId: string): ConversationState | null {
    const session = this.sessions.get(sessionId)
    
    if (!session) {
      return null
    }

    // Check if session has expired
    const now = Date.now()
    if (now - session.lastAccessed > session.ttl) {
      this.sessions.delete(sessionId)
      return null
    }

    // Update last accessed time
    session.lastAccessed = now
    return session.state
  }

  // Set session state
  public setSession(sessionId: string, state: ConversationState, ttl?: number): void {
    const now = Date.now()
    
    this.sessions.set(sessionId, {
      state,
      createdAt: this.sessions.get(sessionId)?.createdAt || now,
      lastAccessed: now,
      ttl: ttl || this.defaultTTL
    })

    // Trigger cleanup if we're approaching the limit
    if (this.sessions.size > this.maxSessions * 0.9) {
      this.cleanup()
    }
  }

  // Delete session
  public deleteSession(sessionId: string): boolean {
    return this.sessions.delete(sessionId)
  }

  // Get session metadata (for debugging/monitoring)
  public getSessionMetadata(sessionId: string): { 
    exists: boolean
    createdAt?: Date
    lastAccessed?: Date
    expiresAt?: Date
  } {
    const session = this.sessions.get(sessionId)
    
    if (!session) {
      return { exists: false }
    }

    return {
      exists: true,
      createdAt: new Date(session.createdAt),
      lastAccessed: new Date(session.lastAccessed),
      expiresAt: new Date(session.lastAccessed + session.ttl)
    }
  }

  // Get storage stats (for monitoring)
  public getStats(): {
    totalSessions: number
    oldestSession?: Date
    newestSession?: Date
    memoryUsage: number
  } {
    const sessions = Array.from(this.sessions.values())
    
    if (sessions.length === 0) {
      return {
        totalSessions: 0,
        memoryUsage: 0
      }
    }

    const sorted = sessions.sort((a, b) => a.createdAt - b.createdAt)
    
    return {
      totalSessions: this.sessions.size,
      oldestSession: new Date(sorted[0].createdAt),
      newestSession: new Date(sorted[sorted.length - 1].createdAt),
      memoryUsage: this.estimateMemoryUsage()
    }
  }

  // Estimate memory usage (rough approximation)
  private estimateMemoryUsage(): number {
    // Rough estimate: 1KB per session (very conservative)
    return this.sessions.size * 1024
  }

  // Export all sessions (for backup/migration)
  public exportSessions(): Record<string, SessionData> {
    return Object.fromEntries(this.sessions.entries())
  }

  // Import sessions (for restore/migration)
  public importSessions(data: Record<string, SessionData>): void {
    this.sessions.clear()
    Object.entries(data).forEach(([key, value]) => {
      this.sessions.set(key, value)
    })
    this.cleanup() // Clean up any expired sessions immediately
  }
}

// Singleton instance
let sessionStorage: SessionStorage | null = null

export function getSessionStorage(): SessionStorage {
  if (!sessionStorage) {
    sessionStorage = new SessionStorage()
  }
  return sessionStorage
}

// Cleanup on process exit
if (typeof process !== 'undefined') {
  process.on('exit', () => {
    sessionStorage?.stopCleanup()
  })
}