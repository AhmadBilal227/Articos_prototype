import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import type { ResearchContext, AgentResponse } from './types'

const COMPREHENSIVE_CONTEXT_PROMPT = `You are Articos, a UX research assistant. After the user's initial input, ask ALL necessary questions at once to avoid back-and-forth.

Current context:
{context}

For Discovery Research, focus on methodology:
1. What are you researching? (product, service, website, process)
2. What's your main research objective?
3. Who should we include in the research?
4. What specific aspects need investigation?
5. Any constraints or special considerations?

For Problem Validation, ask:
1. What's the specific problem you're validating?
2. Who experiences this problem?
3. What's your current hypothesis about the problem?
4. What would success look like?

For Solution Validation, ask:
1. What solution are you testing?
2. Who are your target users?
3. What are the key features to validate?
4. What metrics define success?

Format the questions naturally in a single paragraph or bulleted list. Make it clear you'll fill in any gaps during research.

Output JSON:
{
  "message": "Your comprehensive question set here",
  "isComplete": true,
  "suggestedQuestions": [] // Leave empty since we're asking everything at once
}`

export class ComprehensiveContextGatherer {
  private model: ChatOpenAI

  constructor(apiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
    })
  }

  async getAllQuestions(context: ResearchContext, lastUserInput: string): Promise<AgentResponse> {
    try {
      const contextSummary = this.summarizeContext(context)
      
      const response = await this.model.invoke([
        new SystemMessage(COMPREHENSIVE_CONTEXT_PROMPT.replace('{context}', contextSummary)),
        new HumanMessage(`User just said: "${lastUserInput}"\n\nProvide all necessary questions at once.`)
      ])

      const content = response.content.toString()
      
      // Extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        // Fallback response
        return {
          message: this.getDefaultQuestions(context),
          isComplete: true
        }
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        message: parsed.message,
        suggestedQuestions: [],
        isComplete: true // Always true since we're asking everything at once
      }
    } catch (error) {
      console.error('Comprehensive context gathering error:', error)
      return {
        message: this.getDefaultQuestions(context),
        isComplete: true
      }
    }
  }

  private getDefaultQuestions(context: ResearchContext): string {
    if (context.researchType === 'discovery') {
      return `Thanks for choosing discovery research! To get you the best insights, please share:

• What specific product, feature, or website are you researching?
• Who are your target users or audience?  
• What are your main goals - what do you want to learn?
• Are there specific competitors or benchmarks we should analyze?
• Any particular pain points or hypotheses you want to validate?

Feel free to answer what you can - I'll research and fill in any gaps!`
    } else if (context.researchType === 'problem-validation') {
      return `Great! For effective problem validation, please tell me:

• What's the specific problem you're validating?
• Who experiences this problem (your target users)?
• What's your current hypothesis about the problem?
• What would success look like for this validation?

Share what you know - I'll help research the rest!`
    } else if (context.researchType === 'solution-validation') {
      return `Perfect! To validate your solution effectively, please share:

• What solution or feature are you testing?
• Who are your target users?
• What are the key aspects to validate?
• How will you measure success?

Answer what you can - I'll help fill in the gaps through research!`
    } else if (context.researchType === 'landing-page-url') {
      return `I'll analyze the website for you! Please provide:

• The website URL you want to analyze
• Any specific aspects you want to focus on (design, messaging, usability, etc.)
• Your target audience (if different from current)
• What you want to learn from this analysis

Just share the URL and I'll research the rest!`
    } else if (context.researchType === 'landing-page-screenshot') {
      return `I'll analyze your landing page screenshot! Please:

• Upload or describe the screenshot/design
• Tell me about your target audience
• What specific aspects concern you (messaging, layout, CTA, etc.)?
• What are your conversion goals?

Share what you have - I'll provide comprehensive analysis!`
    }

    return `To help with your research, please tell me:

• What are you researching (product/feature/website)?
• Who are your target users?
• What do you want to learn?
• Any specific focus areas or competitors?

Share what you can - I'll research and fill in any gaps!`
  }

  private summarizeContext(context: ResearchContext): string {
    const parts: string[] = []
    
    if (context.researchSubject) {
      parts.push(`Research Subject: ${context.researchSubject}`)
    }
    if (context.targetAudience) {
      parts.push(`Target Audience: ${context.targetAudience}`)
    }
    if (context.researchGoals.length > 0) {
      parts.push(`Goals: ${context.researchGoals.join(', ')}`)
    }
    if (context.researchType) {
      parts.push(`Research Type: ${context.researchType}`)
    }

    return parts.length > 0 ? parts.join('\n') : 'Initial research request'
  }
}