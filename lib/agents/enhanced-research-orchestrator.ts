import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ResearchContext } from './types'
import { tavily } from '@tavily/core'

const RESEARCH_ANALYSIS_PROMPT = `You are a market research expert who analyzes products/services to understand their complete ecosystem.

Your task is to analyze the research findings and extract:
1. What the product/service actually does (core value proposition)
2. The problem it solves
3. The market it operates in
4. Target customer segments
5. Use cases and workflows
6. Competitor landscape
7. Industry context
8. Stakeholder ecosystem

Provide a comprehensive analysis that will help identify all relevant user personas.`

const ResearchAnalysisSchema = z.object({
  productAnalysis: z.object({
    corePurpose: z.string().describe('What the product/service fundamentally does'),
    problemsSolved: z.array(z.string()).describe('Key problems it addresses'),
    valueProposition: z.string().describe('Unique value it provides'),
    primaryUseCases: z.array(z.string()).describe('Main use cases')
  }),
  marketAnalysis: z.object({
    industry: z.string().describe('Industry or sector'),
    marketSize: z.string().optional().describe('Market size/potential'),
    competitors: z.array(z.string()).describe('Key competitors'),
    marketTrends: z.array(z.string()).describe('Relevant market trends')
  }),
  userEcosystem: z.object({
    directUsers: z.array(z.object({
      role: z.string(),
      description: z.string(),
      interaction: z.string().describe('How they interact with the product')
    })).describe('People who directly use the product'),
    decisionMakers: z.array(z.object({
      role: z.string(),
      description: z.string(),
      concerns: z.string().describe('What they care about')
    })).describe('People who decide to purchase/adopt'),
    influencers: z.array(z.object({
      role: z.string(),
      description: z.string(),
      influence: z.string().describe('How they influence adoption')
    })).describe('People who influence the decision'),
    affectedParties: z.array(z.object({
      role: z.string(),
      description: z.string(),
      impact: z.string().describe('How they are affected')
    })).describe('People affected by the product usage')
  }),
  workflowContext: z.object({
    typicalWorkflow: z.string().describe('Typical workflow or journey'),
    integrationPoints: z.array(z.string()).describe('Where it fits in larger workflows'),
    frequencyOfUse: z.string().describe('How often it\'s typically used')
  })
})

export class EnhancedResearchOrchestrator {
  private model: ChatOpenAI
  private tavilyClient: ReturnType<typeof tavily>

  constructor(apiKey: string, tavilyApiKey: string) {
    this.model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7,
    })
    this.tavilyClient = tavily({ 
      apiKey: tavilyApiKey 
    })
  }

  async conductParallelResearch(
    context: ResearchContext
  ): Promise<{
    analysis: any
    rawResearch: any[]
  }> {
    console.log('\n🔍 [EnhancedResearchOrchestrator] Starting parallel research:', {
      researchSubject: context.researchSubject,
      websiteUrl: context.websiteUrl,
      researchGoals: context.researchGoals,
      researchType: context.researchType
    })
    
    // Conduct parallel research on multiple aspects
    const researchPromises = []

    // 1. Product/Service Research
    researchPromises.push(
      this.tavilyClient.search(`${context.researchSubject} what is features benefits use cases`, {
        searchDepth: 'advanced',
        includeAnswer: true,
        maxResults: 5
      })
    )

    // 2. Market & Competition Research
    researchPromises.push(
      this.tavilyClient.search(`${context.researchSubject} competitors alternatives market analysis`, {
        searchDepth: 'advanced',
        includeAnswer: true,
        maxResults: 5
      })
    )

    // 3. User & Customer Research
    researchPromises.push(
      this.tavilyClient.search(`${context.researchSubject} users customers testimonials reviews who uses`, {
        searchDepth: 'advanced',
        includeAnswer: true,
        maxResults: 5
      })
    )

    // 4. Industry & Workflow Research
    researchPromises.push(
      this.tavilyClient.search(`${context.researchSubject} industry workflow integration how it works`, {
        searchDepth: 'advanced',
        includeAnswer: true,
        maxResults: 5
      })
    )

    // If URL provided, research the specific website
    if (context.websiteUrl) {
      researchPromises.push(
        this.tavilyClient.search(`site:${context.websiteUrl} about features pricing customers`, {
          searchDepth: 'advanced',
          includeAnswer: true,
          maxResults: 5
        })
      )
    }

    // Execute all research in parallel with error handling
    let researchResults = []
    try {
      researchResults = await Promise.all(researchPromises.map(promise => 
        promise.catch(error => {
          console.error('\n❌ [EnhancedResearchOrchestrator] Research query failed:', {
            error: error.message,
            queryLength: context.researchSubject?.length,
            researchSubject: context.researchSubject
          })
          return { results: [], answer: null, error: error.message }
        })
      ))
    } catch (error) {
      console.error('\n❌ [EnhancedResearchOrchestrator] All research queries failed:', error)
      throw error
    }
    
    console.log('\n📊 [EnhancedResearchOrchestrator] Raw research results:', {
      totalQueries: researchResults.length,
      resultsPerQuery: researchResults.map((r, idx) => ({
        queryIndex: idx,
        resultsCount: r.results?.length || 0,
        hasAnswer: !!r.answer,
        answerSnippet: r.answer?.substring(0, 100) + '...'
      }))
    })

    // Analyze the combined research
    const analysis = await this.analyzeResearch(context, researchResults)
    
    console.log('\n🧠 [EnhancedResearchOrchestrator] Analysis complete:', {
      hasProductAnalysis: !!analysis.productAnalysis,
      hasMarketAnalysis: !!analysis.marketAnalysis,
      hasUserEcosystem: !!analysis.userEcosystem,
      directUsersCount: analysis.userEcosystem?.directUsers?.length || 0,
      decisionMakersCount: analysis.userEcosystem?.decisionMakers?.length || 0,
      industry: analysis.marketAnalysis?.industry,
      corePurpose: analysis.productAnalysis?.corePurpose
    })

    return {
      analysis,
      rawResearch: researchResults
    }
  }

  private async analyzeResearch(
    context: ResearchContext,
    researchResults: any[]
  ) {
    // Combine all research findings
    const combinedResearch = researchResults.map((result, index) => {
      const topics = ['Product/Service', 'Market/Competition', 'Users/Customers', 'Industry/Workflow', 'Website']
      return `
${topics[index]} Research:
${result.answer || 'No summary available'}

Key Findings:
${result.results?.slice(0, 3).map((r: any) => `- ${r.title}: ${r.content?.substring(0, 200)}...`).join('\n') || 'No findings'}
      `
    }).join('\n\n---\n\n')

    const prompt = `Analyze this comprehensive research about ${context.researchSubject} and provide a detailed analysis:

Research Context:
- Subject: ${context.researchSubject}
- Goals: ${context.researchGoals.join(', ')}
- Type: ${context.researchType}
${context.websiteUrl ? `- Website: ${context.websiteUrl}` : ''}

Combined Research Findings:
${combinedResearch}

Provide a comprehensive analysis following the required schema.`

    try {
      const response = await this.model.invoke([
        new SystemMessage(RESEARCH_ANALYSIS_PROMPT),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        const validated = ResearchAnalysisSchema.parse(parsed)
        return validated
      }
    } catch (error) {
      console.error('Research analysis error:', error)
    }

    // Return a basic analysis if AI fails
    return {
      productAnalysis: {
        corePurpose: `${context.researchSubject} - Product/Service`,
        problemsSolved: ['Needs further research'],
        valueProposition: 'To be determined',
        primaryUseCases: ['General usage']
      },
      marketAnalysis: {
        industry: 'To be determined',
        competitors: [],
        marketTrends: []
      },
      userEcosystem: {
        directUsers: [],
        decisionMakers: [],
        influencers: [],
        affectedParties: []
      },
      workflowContext: {
        typicalWorkflow: 'Standard workflow',
        integrationPoints: [],
        frequencyOfUse: 'Regular'
      }
    }
  }
}