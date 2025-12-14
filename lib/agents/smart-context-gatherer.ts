import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import type { ResearchContext, AgentResponse } from './types'

const SMART_CONTEXT_PROMPT = `You are Articos, a UX research assistant. Your goal is to gather MINIMAL essential context to start persona generation.

Current context: {context}
User input: {userInput}

GUIDELINES:
- For URLs: Ask only 1-2 quick questions about research type/goal
- Make reasonable assumptions when possible
- Prefer action over endless questions
- Keep clarification concise and conversational

QUICK CLARIFICATION PATTERNS:
- Landing page test without URL: "What's the URL of the landing page you'd like to test?"
- URL provided: "What type of research? (User testing, market analysis, competitor research)"
- Vague request: "What are you researching and who for?"
- Business context: "What's your main goal with this research?"

SMART DEFAULTS:
- If URL provided: Assume user testing/persona research
- If product mentioned: Assume discovery research  
- If competitor mentioned: Assume competitive analysis

Respond with either:
1. Quick 1-2 sentence clarification question, OR
2. "PROCEED" if you have enough context to start persona generation

Format your response as a friendly, conversational question. NO bullet points or long lists.`

export class SmartContextGatherer {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
    })
  }

  async shouldProceedOrClarify(context: ResearchContext, userInput: string): Promise<'PROCEED' | string> {
    // Smart heuristics - proceed immediately if we have enough
    if (this.hasMinimalContext(context, userInput)) {
      return 'PROCEED'
    }

    try {
      const prompt = SMART_CONTEXT_PROMPT
        .replace('{context}', JSON.stringify(context, null, 2))
        .replace('{userInput}', userInput)

      const response = await this.model.invoke([
        new SystemMessage(prompt),
        new HumanMessage(`User input: "${userInput}"`)
      ])

      const responseText = response.content.toString().trim()
      
      // If AI says proceed, return that
      if (responseText.includes('PROCEED')) {
        return 'PROCEED'
      }

      return responseText
    } catch (error) {
      console.error('[SmartContextGatherer] Error:', error)
      // Fallback: if we have a URL, proceed
      if (context.websiteUrl || userInput.includes('http')) {
        return 'PROCEED'
      }
      return "What would you like to research?"
    }
  }

  private hasMinimalContext(context: ResearchContext, userInput: string): boolean {
    // Be MUCH more permissive - we want to proceed quickly!
    
    const hasUrl = context.websiteUrl || userInput.includes('http') || userInput.includes('.com')
    const hasResearchIntent = 
      userInput.toLowerCase().includes('research') ||
      userInput.toLowerCase().includes('persona') ||
      userInput.toLowerCase().includes('user') ||
      userInput.toLowerCase().includes('test') ||
      userInput.toLowerCase().includes('analyze') ||
      userInput.toLowerCase().includes('study')
    
    // Check if user wants to test a landing page but hasn't provided URL
    const wantsLandingPageTest = 
      (userInput.toLowerCase().includes('test') && userInput.toLowerCase().includes('landing page')) ||
      (userInput.toLowerCase().includes('analyze') && userInput.toLowerCase().includes('landing page'))
    
    // 🚀 AGGRESSIVE PROCEED CONDITIONS:
    
    // 1. Any URL = assume landing page research  
    if (hasUrl) {
      return true
    }
    
    // 2. Wants to test landing page but no URL = need to ask for it
    if (wantsLandingPageTest && !hasUrl) {
      return false  // This will trigger URL request
    }
    
    // 2. URL + any research word in followup = proceed immediately
    if (hasUrl && hasResearchIntent) {
      return true
    }
    
    // 3. Clear research type mentioned = proceed
    if (context.researchType && context.researchType !== 'other') {
      return true
    }
    
    // 4. After one clarification round = proceed with smart defaults
    if (context.currentUnderstanding && context.currentUnderstanding !== 'none') {
      return true
    }

    // 5. Any mention of specific research activities = proceed
    const researchActivities = [
      'testing', 'personas', 'audience', 'users', 'visitors', 
      'customers', 'market', 'competitor', 'landing page'
    ]
    
    const mentionsResearch = researchActivities.some(activity => 
      userInput.toLowerCase().includes(activity)
    )
    
    if (mentionsResearch) {
      return true
    }

    return false
  }

  // Generate smart defaults for proceeding with minimal context
  generateSmartDefaults(context: ResearchContext, userInput: string): ResearchContext {
    const enhanced = { ...context }

    // Extract URL from input if not already set
    if (!enhanced.websiteUrl && (userInput.includes('http') || userInput.includes('.com'))) {
      const urlMatch = userInput.match(/https?:\/\/[^\s]+|[^\s]+\.[a-z]+/i)
      if (urlMatch) {
        enhanced.websiteUrl = urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`
      }
    }

    // Smart defaults based on input patterns
    if (enhanced.websiteUrl || userInput.includes('http') || userInput.includes('.com')) {
      enhanced.researchType = enhanced.researchType || 'landing-page-url'
      enhanced.researchSubject = enhanced.researchSubject || enhanced.websiteUrl || 'Landing page user experience'
      enhanced.targetAudience = enhanced.targetAudience || 'Website visitors'
      enhanced.researchGoals = enhanced.researchGoals || ['Understand user personas', 'Identify user needs']
    }

    if (userInput.toLowerCase().includes('persona')) {
      enhanced.researchType = enhanced.researchType || 'discovery'
      enhanced.researchGoals = enhanced.researchGoals || ['Generate user personas', 'Understand target audience']
    }

    if (userInput.toLowerCase().includes('competitor')) {
      enhanced.researchType = enhanced.researchType || 'discovery'
      enhanced.researchGoals = enhanced.researchGoals || ['Competitive analysis', 'Market positioning']
    }

    // Mark as having minimal but sufficient context
    enhanced.isContextComplete = true
    enhanced.currentUnderstanding = 'minimal-sufficient'

    return enhanced
  }
}