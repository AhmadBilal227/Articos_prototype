// Simple logger for debugging

export class PersonaPipelineLogger {
  constructor(private sessionId: string) {}
  
  logDebugInfo(event: string, message: string, data?: any) {
    console.log(`[${this.sessionId}] ${event}: ${message}`, data)
  }
  
  logApiKeyValidation(...args: any[]) {
    console.log('[API Keys]', args)
  }
  
  logApiKeyError(keys: string[]) {
    console.error('[API Keys] Missing:', keys)
  }
  
  logResearchFallback(message: string, reason: string) {
    console.log('[Research Fallback]', message, reason)
  }
  
  logPipelineComplete(personas: any[], duration: number, source: string) {
    console.log('[Pipeline Complete]', {
      personaCount: personas.length,
      duration,
      source
    })
  }
}