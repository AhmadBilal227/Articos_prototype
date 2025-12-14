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
      modelName: 'gpt-5.2',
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
    console.log('\n🔍 [EnhancedResearchOrchestrator] Starting multi-step research:', {
      researchSubject: context.researchSubject,
      websiteUrl: context.websiteUrl,
      researchGoals: context.researchGoals,
      researchType: context.researchType
    })
    
    // Check for special cases (search engines, etc.)
    const isSearchEngine = context.researchSubject.toLowerCase().includes('google') || 
                          context.researchSubject.toLowerCase().includes('bing') ||
                          context.researchSubject.toLowerCase().includes('search engine')
    
    if (isSearchEngine) {
      // Quick, targeted research for search engines
      const searchEngineResults = await this.tavilyClient.search(
        `${context.researchSubject} users demographics who uses statistics`,
        { searchDepth: 'basic', includeAnswer: true, maxResults: 3 }
      )
      
      // Return immediately with search engine personas
      return {
        analysis: {
          productAnalysis: {
            corePurpose: 'Web search and information discovery',
            problemsSolved: ['Finding information online', 'Research', 'Navigation'],
            valueProposition: 'Fast, accurate search results',
            primaryUseCases: ['General search', 'Research', 'Shopping', 'Local search']
          },
          marketAnalysis: {
            industry: 'Search Engine / Technology',
            marketSize: 'Global - billions of users',
            competitors: ['Bing', 'DuckDuckGo', 'Yahoo'],
            marketTrends: ['AI integration', 'Privacy focus', 'Voice search']
          },
          userEcosystem: {
            directUsers: [
              { role: 'General Internet User', description: 'Anyone searching for information', interaction: 'Daily searches' },
              { role: 'Student', description: 'Academic research and homework', interaction: 'Regular educational searches' },
              { role: 'Professional Researcher', description: 'In-depth research for work', interaction: 'Advanced search features' },
              { role: 'Small Business Owner', description: 'Local SEO and business visibility', interaction: 'Google My Business' },
              { role: 'Developer', description: 'Technical documentation and coding help', interaction: 'Programming queries' }
            ],
            decisionMakers: [
              { role: 'Digital Marketing Manager', description: 'SEO and SEM strategies', concerns: 'Search visibility and ads' },
              { role: 'IT Administrator', description: 'Enterprise search settings', concerns: 'Security and productivity' }
            ],
            influencers: [],
            affectedParties: []
          },
          workflowContext: {
            typicalWorkflow: 'Query → Results → Click → Information',
            integrationPoints: ['Browser', 'Mobile apps', 'Voice assistants'],
            frequencyOfUse: 'Multiple times daily'
          }
        },
        rawResearch: [searchEngineResults]
      }
    }

    // STEP 1: Streamlined research (reduced from 5 to 3 results)
    const initialResearchPromises = []

    // 1. Core product research (reduced results)
    initialResearchPromises.push(
      this.tavilyClient.search(`${context.researchSubject} what is features target users`, {
        searchDepth: 'basic', // Changed from 'advanced' to 'basic' for speed
        includeAnswer: true,
        maxResults: 3 // Reduced from 5
      })
    )

    // Execute initial research with error handling
    let initialResults = []
    try {
      initialResults = await Promise.all(initialResearchPromises.map(promise => 
        promise.catch(error => {
          console.error('\n❌ [EnhancedResearchOrchestrator] Initial research query failed:', {
            error: error.message,
            queryLength: context.researchSubject?.length,
            researchSubject: context.researchSubject
          })
          return { results: [], answer: null, error: error.message }
        })
      ))
    } catch (error) {
      console.error('\n❌ [EnhancedResearchOrchestrator] Initial research failed:', error)
      throw error
    }

    console.log('\n📊 [EnhancedResearchOrchestrator] Initial research complete, analyzing for follow-up queries...')

    // STEP 2: Skip follow-up queries for speed - go straight to demographics
    const additionalPromises = [
      // Quick demographics lookup
      this.tavilyClient.search(`${context.researchSubject} who uses target audience`, {
        searchDepth: 'basic',
        includeAnswer: true,
        maxResults: 2
      })
    ]

    // If URL provided, do quick site lookup
    if (context.websiteUrl) {
      additionalPromises.push(
        this.tavilyClient.search(`site:${context.websiteUrl} about`, {
          searchDepth: 'basic',
          includeAnswer: true,
          maxResults: 1
        })
      )
    }

    // Execute additional research
    let additionalResults = []
    try {
      additionalResults = await Promise.all(additionalPromises.map(promise => 
        promise.catch(error => {
          console.error('\n❌ [EnhancedResearchOrchestrator] Additional query failed:', error.message)
          return { results: [], answer: null, error: error.message }
        })
      ))
    } catch (error) {
      console.error('\n❌ [EnhancedResearchOrchestrator] Additional research failed:', error)
    }

    // Combine all results (no complex weighting for speed)
    const allResearchResults = [...initialResults, ...additionalResults]
    
    console.log('\n📊 [EnhancedResearchOrchestrator] Combined research results:', {
      initialQueries: initialResults.length,
      additionalQueries: additionalResults.length,
      totalResults: allResearchResults.length
    })

    // Analyze research quickly
    const analysis = await this.analyzeResearch(context, allResearchResults)
    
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
      rawResearch: allResearchResults
    }
  }

  private async generateFollowUpQueries(
    context: ResearchContext, 
    initialResults: any[]
  ): Promise<string[]> {
    try {
      // Extract key insights from initial research
      const combinedAnswers = initialResults
        .filter(r => r.answer)
        .map(r => r.answer)
        .join('\n')
      
      const prompt = `Based on initial research about ${context.researchSubject}, generate 3-5 specific follow-up search queries to identify:
      
1. Specific user roles and job titles who use this product
2. Market segments and company sizes
3. Use cases and workflows
4. Pain points and needs addressed
5. Decision-making factors

Initial research findings:
${combinedAnswers.substring(0, 1000)}...

Generate focused queries that will help identify specific personas. Return as a JSON array of strings.`

      const response = await this.model.invoke([
        new SystemMessage('You are a research query generator. Generate specific, targeted search queries.'),
        new HumanMessage(prompt)
      ])

      const content = response.content.toString()
      const jsonMatch = content.match(/\[[\s\S]*\]/)
      
      if (jsonMatch) {
        const queries = JSON.parse(jsonMatch[0])
        return queries.slice(0, 5) // Limit to 5 queries
      }
    } catch (error) {
      console.error('[EnhancedResearchOrchestrator] Failed to generate follow-up queries:', error)
    }

    // Fallback queries
    return [
      `${context.researchSubject} small business vs enterprise users`,
      `${context.researchSubject} job roles titles who uses`,
      `${context.researchSubject} customer success stories case studies`
    ]
  }

  private weightResearchResults(initialResults: any[], followUpResults: any[]): any[] {
    // Weight initial results 2x more than follow-up
    const weighted = []
    
    // Add initial results with higher weight
    initialResults.forEach(result => {
      if (result.answer || result.results?.length > 0) {
        weighted.push({
          ...result,
          weight: 2,
          source: 'initial'
        })
      }
    })
    
    // Add follow-up results with standard weight
    followUpResults.forEach(result => {
      if (result.answer || result.results?.length > 0) {
        weighted.push({
          ...result,
          weight: 1,
          source: 'followup'
        })
      }
    })
    
    return weighted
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