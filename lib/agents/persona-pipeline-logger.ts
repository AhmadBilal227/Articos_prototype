export interface PersonaPipelineEvent {
  timestamp: number
  stage: string
  level: 'info' | 'warn' | 'error' | 'debug'
  message: string
  data?: any
  duration?: number
  success?: boolean
  errorDetails?: {
    code?: string
    stack?: string
    cause?: any
  }
}

export class PersonaPipelineLogger {
  private events: PersonaPipelineEvent[] = []
  private maxEvents = 100
  private sessionId: string

  constructor(sessionId: string = 'default') {
    this.sessionId = sessionId
  }

  private log(stage: string, level: PersonaPipelineEvent['level'], message: string, data?: any, duration?: number, success?: boolean, error?: Error) {
    const event: PersonaPipelineEvent = {
      timestamp: Date.now(),
      stage,
      level,
      message,
      data,
      duration,
      success
    }

    if (error) {
      event.errorDetails = {
        code: error.name,
        stack: error.stack,
        cause: (error as any).cause // ES2022 feature, cast to any for compatibility
      }
    }

    this.events.push(event)

    // Keep only recent events
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents)
    }

    // Log to console with appropriate level
    const logMessage = `[PersonaPipeline:${stage}] ${message}`
    switch (level) {
      case 'error':
        console.error(logMessage, data, error)
        break
      case 'warn':
        console.warn(logMessage, data)
        break
      case 'debug':
        console.debug(logMessage, data)
        break
      default:
        console.log(logMessage, data)
    }
  }

  // API Key and Environment Validation
  logApiKeyValidation(openaiKey: boolean, tavilyKey: boolean, screenshotKey: boolean) {
    this.log('api_validation', 'info', 'API key validation completed', {
      openai: openaiKey,
      tavily: tavilyKey,
      screenshot: screenshotKey,
      capabilities: this.determineCapabilities(openaiKey, tavilyKey, screenshotKey)
    }, undefined, openaiKey || tavilyKey)
  }

  logApiKeyError(missingKeys: string[]) {
    this.log('api_validation', 'error', `Missing API keys: ${missingKeys.join(', ')}`, {
      missingKeys,
      impact: 'Will use fallback persona generation'
    }, undefined, false)
  }

  // URL Analysis and Web Scraping
  logUrlAnalysisStart(url: string, method: 'scraping' | 'research' | 'fallback') {
    this.log('url_analysis', 'info', `Starting URL analysis using ${method}`, { url, method })
  }

  logWebScrapingSuccess(url: string, data: any, duration: number) {
    this.log('web_scraping', 'info', 'Web scraping completed successfully', {
      url,
      businessType: data.businessType,
      industry: data.industry,
      featuresFound: data.features?.length || 0,
      ctasFound: data.callsToAction?.length || 0,
      pageSize: data.technicalInfo?.performance?.pageSize,
      loadTime: data.technicalInfo?.performance?.loadTime
    }, duration, true)
  }

  logWebScrapingError(url: string, error: Error, duration: number) {
    this.log('web_scraping', 'error', 'Web scraping failed', {
      url,
      willUseResearchFallback: true
    }, duration, false, error)
  }

  logResearchFallback(url: string, reason: string) {
    this.log('research_fallback', 'warn', `Using research fallback: ${reason}`, { url })
  }

  // Route Selection and Decision Tracking
  logRouteSelection(selectedRoute: string, availableRoutes: string[], reason: string, context: any) {
    this.log('route_selection', 'info', `Selected AI route: ${selectedRoute}`, {
      selectedRoute,
      availableRoutes,
      reason,
      hasEnhancedResearch: availableRoutes.includes('enhanced_research'),
      hasIntelligentPersonas: availableRoutes.includes('intelligent_personas'),
      hasDynamicFallback: availableRoutes.includes('dynamic_fallback'),
      hasBasicFallback: availableRoutes.includes('basic_fallback'),
      context: {
        hasOpenAI: context.hasOpenAI,
        hasTavily: context.hasTavily,
        hasUrl: !!context.websiteUrl,
        researchSubject: context.researchSubject
      }
    })
  }

  logAgentAvailability(agents: { [key: string]: boolean }) {
    this.log('agent_availability', 'info', 'Checking agent availability', {
      enhancedResearchOrchestrator: agents.enhancedResearchOrchestrator,
      intelligentPersonaIdentifier: agents.intelligentPersonaIdentifier,
      dynamicPersonaIdentifier: agents.dynamicPersonaIdentifier,
      websiteAnalyzer: agents.websiteAnalyzer,
      deepResearchAgent: agents.deepResearchAgent,
      totalAvailableAgents: Object.values(agents).filter(Boolean).length
    })
  }

  logRouteAttempt(route: string, startTime: number) {
    this.log('route_attempt', 'info', `Attempting ${route} route`, {
      route,
      startTime,
      expectedCapabilities: this.getRouteCapabilities(route)
    })
  }

  logRouteSuccess(route: string, result: any, duration: number) {
    this.log('route_success', 'info', `${route} route succeeded`, {
      route,
      duration,
      personaCount: result.personas?.length || 0,
      hasRationale: !!result.rationale,
      primaryPersonas: result.personas?.filter((p: any) => p.preSelected)?.map((p: any) => p.role) || []
    })
  }

  logRouteFailure(route: string, error: Error, duration: number, willTryFallback: string) {
    this.log('route_failure', 'error', `${route} route failed`, {
      route,
      duration,
      error: error.message,
      willTryFallback,
      remainingOptions: this.getRemainingRoutes(route)
    }, duration, false, error)
  }

  // Enhanced Research Orchestration
  logEnhancedResearchStart(context: any) {
    this.log('enhanced_research', 'info', 'Starting enhanced research orchestration', {
      researchSubject: context.researchSubject,
      researchType: context.researchType,
      hasUrl: !!context.websiteUrl
    })
  }

  logEnhancedResearchSuccess(analysis: any, duration: number) {
    this.log('enhanced_research', 'info', 'Enhanced research completed', {
      productPurpose: analysis.productAnalysis?.corePurpose,
      userTypes: analysis.userEcosystem?.directUsers?.length,
      marketInsights: !!analysis.marketAnalysis,
      competitorCount: analysis.marketAnalysis?.competitors?.length
    }, duration, true)
  }

  logEnhancedResearchError(error: Error, duration: number) {
    this.log('enhanced_research', 'error', 'Enhanced research failed', {
      willUseIntelligentFallback: true
    }, duration, false, error)
  }

  // Persona Generation
  logPersonaGenerationStart(method: 'intelligent' | 'dynamic' | 'fallback', context: any) {
    this.log('persona_generation', 'info', `Starting ${method} persona generation`, {
      method,
      researchSubject: context.researchSubject,
      industry: context.industry || 'unknown'
    })
  }

  logIntelligentPersonaSuccess(personas: any[], duration: number) {
    this.log('persona_generation', 'info', 'Intelligent persona generation successful', {
      personaCount: personas.length,
      primaryPersonas: personas.filter(p => p.preSelected).map(p => p.role),
      method: 'intelligent'
    }, duration, true)
  }

  logIntelligentPersonaError(error: Error, duration: number) {
    this.log('persona_generation', 'error', 'Intelligent persona generation failed', {
      willUseDynamicFallback: true
    }, duration, false, error)
  }

  logDynamicPersonaSuccess(personas: any[], duration: number) {
    this.log('persona_generation', 'info', 'Dynamic persona generation successful', {
      personaCount: personas.length,
      method: 'dynamic'
    }, duration, true)
  }

  logDynamicPersonaError(error: Error, duration: number) {
    this.log('persona_generation', 'error', 'Dynamic persona generation failed', {
      willUseFallbackTemplates: true
    }, duration, false, error)
  }

  logFallbackPersonaGeneration(personas: any[], reason: string) {
    this.log('persona_generation', 'warn', 'Using fallback persona generation', {
      reason,
      personaCount: personas.length,
      personas: personas.map(p => p.role),
      method: 'fallback'
    }, undefined, true)
  }

  // Attribute Generation
  logAttributeGenerationStart(personaCount: number) {
    this.log('attribute_generation', 'info', 'Starting attribute generation', { personaCount })
  }

  logAttributeGenerationSuccess(totalAttributes: number, duration: number) {
    this.log('attribute_generation', 'info', 'Attribute generation completed', {
      totalAttributes,
      averagePerPersona: Math.round(totalAttributes / (totalAttributes > 0 ? 1 : 1))
    }, duration, true)
  }

  logAttributeGenerationError(error: Error, duration: number) {
    this.log('attribute_generation', 'error', 'Attribute generation failed', {
      willUseBasicAttributes: true
    }, duration, false, error)
  }

  // Pipeline Summary
  logPipelineComplete(finalPersonas: any[], totalDuration: number, method: string) {
    const success = finalPersonas && finalPersonas.length > 0
    this.log('pipeline_complete', success ? 'info' : 'error', 'Persona pipeline completed', {
      success,
      method,
      personaCount: finalPersonas?.length || 0,
      totalDuration,
      personas: finalPersonas?.map(p => ({
        role: p.role,
        preSelected: p.preSelected,
        attributeCount: p.attributes?.length || 0
      })) || []
    }, totalDuration, success)
  }

  // Debug and Analysis
  logDebugInfo(stage: string, message: string, data?: any) {
    this.log(stage, 'debug', message, data)
  }

  logPerformanceMetric(stage: string, metric: string, value: number, unit: string = 'ms') {
    this.log(`performance:${stage}`, 'debug', `${metric}: ${value}${unit}`, { metric, value, unit })
  }

  // Get pipeline status and insights
  getPipelineStatus() {
    const stages = this.getStageAnalysis()
    const errors = this.events.filter(e => e.level === 'error')
    const warnings = this.events.filter(e => e.level === 'warn')
    const lastEvent = this.events[this.events.length - 1]

    return {
      sessionId: this.sessionId,
      status: errors.length > 0 ? 'failed' : warnings.length > 0 ? 'partial' : 'success',
      stages,
      totalEvents: this.events.length,
      errors: errors.length,
      warnings: warnings.length,
      lastActivity: lastEvent?.timestamp,
      lastStage: lastEvent?.stage
    }
  }

  getDetailedLog() {
    return {
      sessionId: this.sessionId,
      events: this.events,
      summary: this.getPipelineStatus(),
      capabilities: this.getCurrentCapabilities(),
      recommendations: this.generateRecommendations()
    }
  }

  private determineCapabilities(openai: boolean, tavily: boolean, screenshot: boolean) {
    const capabilities = []
    if (openai && tavily) {
      capabilities.push('Enhanced Research', 'Intelligent Personas', 'Dynamic Personas')
    } else if (openai) {
      capabilities.push('Basic AI Generation', 'Dynamic Personas')
    }
    
    if (tavily) {
      capabilities.push('Web Research', 'Market Analysis')
    }
    
    if (screenshot) {
      capabilities.push('Screenshot Generation')
    }
    
    capabilities.push('Web Scraping', 'Fallback Templates')
    
    return capabilities
  }

  private getStageAnalysis() {
    const stageStats: { [key: string]: any } = {}
    
    for (const event of this.events) {
      if (!stageStats[event.stage]) {
        stageStats[event.stage] = {
          events: 0,
          errors: 0,
          warnings: 0,
          totalDuration: 0,
          lastActivity: 0,
          success: null
        }
      }
      
      const stats = stageStats[event.stage]
      stats.events++
      stats.lastActivity = Math.max(stats.lastActivity, event.timestamp)
      
      if (event.level === 'error') stats.errors++
      if (event.level === 'warn') stats.warnings++
      if (event.duration) stats.totalDuration += event.duration
      if (event.success !== undefined) stats.success = event.success
    }
    
    return stageStats
  }

  getCurrentCapabilities() {
    const apiValidation = this.events.find(e => e.stage === 'api_validation')
    if (apiValidation?.data) {
      return this.determineCapabilities(
        apiValidation.data.openai,
        apiValidation.data.tavily,
        apiValidation.data.screenshot
      )
    }
    return ['Unknown - No validation logged']
  }

  private getRouteCapabilities(route: string): string[] {
    const capabilities: { [key: string]: string[] } = {
      'enhanced_research': ['AI Research', 'Market Analysis', 'Competitive Intelligence', 'User Ecosystem Mapping'],
      'intelligent_personas': ['Context-Aware Personas', 'Research-Based Generation', 'Advanced Attributes'],
      'intelligent_fallback': ['Context-Aware Templates', 'Domain Analysis', 'Smart Defaults'],
      'dynamic_fallback': ['Basic AI Generation', 'Template Personas'],
      'basic_fallback': ['Domain Templates', 'Static Personas', 'Manual Context']
    }
    return capabilities[route] || ['Unknown']
  }

  private getRemainingRoutes(failedRoute: string): string[] {
    const routeHierarchy = ['enhanced_research', 'intelligent_personas', 'intelligent_fallback', 'dynamic_fallback', 'basic_fallback']
    const currentIndex = routeHierarchy.indexOf(failedRoute)
    return currentIndex >= 0 ? routeHierarchy.slice(currentIndex + 1) : []
  }

  generateRecommendations(): string[] {
    const recommendations: string[] = []
    const errors = this.events.filter(e => e.level === 'error')
    const warnings = this.events.filter(e => e.level === 'warn')

    // API Key recommendations
    const apiValidation = this.events.find(e => e.stage === 'api_validation')
    if (apiValidation?.data) {
      if (!apiValidation.data.openai) {
        recommendations.push('Add OPENAI_API_KEY for AI-powered persona generation')
      }
      if (!apiValidation.data.tavily) {
        recommendations.push('Add TAVILY_API_KEY for enhanced web research capabilities')
      }
    }

    // Route selection recommendations
    const routeSelection = this.events.find(e => e.stage === 'route_selection')
    if (routeSelection?.data) {
      const selectedRoute = routeSelection.data.selectedRoute
      if (selectedRoute === 'basic_fallback' || selectedRoute === 'dynamic_fallback') {
        recommendations.push('System is using fallback routes - consider adding API keys for better results')
      }
      if (!routeSelection.data.hasEnhancedResearch) {
        recommendations.push('Enhanced research not available - add TAVILY_API_KEY for comprehensive analysis')
      }
    }

    // Route failure analysis
    const routeFailures = errors.filter(e => e.stage === 'route_failure')
    if (routeFailures.length > 0) {
      const failedRoutes = routeFailures.map(e => e.data?.route).filter(Boolean)
      if (failedRoutes.includes('enhanced_research')) {
        recommendations.push('Enhanced research failing - check Tavily API connectivity and rate limits')
      }
      if (failedRoutes.includes('intelligent_personas')) {
        recommendations.push('Intelligent persona generation failing - check OpenAI API status')
      }
    }

    // Web scraping recommendations
    const scrapingErrors = errors.filter(e => e.stage === 'web_scraping')
    if (scrapingErrors.length > 0) {
      recommendations.push('Consider website accessibility - some sites may block automated scraping')
      recommendations.push('Ensure Playwright browser dependencies are installed')
    }

    // Research recommendations
    const researchErrors = errors.filter(e => e.stage.includes('research'))
    if (researchErrors.length > 0) {
      recommendations.push('Check API rate limits and network connectivity')
    }

    // Performance recommendations
    const longDurations = this.events.filter(e => e.duration && e.duration > 30000) // 30 seconds
    if (longDurations.length > 0) {
      recommendations.push('Consider implementing request timeout optimizations')
    }

    if (recommendations.length === 0) {
      recommendations.push('Persona generation pipeline is operating optimally')
    }

    return recommendations
  }

  // Clear old events
  clearEvents() {
    this.events = []
  }

  // Export events for external analysis
  exportEvents() {
    return {
      sessionId: this.sessionId,
      exportTimestamp: Date.now(),
      events: this.events,
      summary: this.getPipelineStatus()
    }
  }
}