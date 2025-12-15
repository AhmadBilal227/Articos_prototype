// API Configuration for switching between old orchestrator and new GPT-5 API

export const API_CONFIG = {
  // Always use the new GPT-5.2 API
  useNewAIAPI: true,
  
  // API endpoints
  endpoints: {
    // Old orchestrator endpoint (complex routing with fallbacks)
    orchestrator: '/api/chat/agentic',
    
    // New GPT-5 API endpoint (direct AI call)
    aiPersonas: '/api/ai-personas'
  },
  
  // Feature flags
  features: {
    // Enable web search for URL analysis
    enableWebSearch: true,
    
    // Show migration warnings in console
    showMigrationWarnings: true
  }
}

export function getPersonaEndpoint(): string {
  if (API_CONFIG.useNewAIAPI) {
    if (API_CONFIG.features.showMigrationWarnings) {
      console.log('[API Config] Using new GPT-5 API endpoint')
    }
    return API_CONFIG.endpoints.aiPersonas
  }
  
  return API_CONFIG.endpoints.orchestrator
}

export function shouldUseNewAPI(): boolean {
  return API_CONFIG.useNewAIAPI
}