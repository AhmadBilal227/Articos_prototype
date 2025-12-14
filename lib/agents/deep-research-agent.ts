import { tavily } from '@tavily/core'
import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'

const DEEP_RESEARCH_PROMPT = `You are a deep research assistant for Articos. Your role is to conduct thorough research based on user needs.

When conducting research:
1. Break down complex questions into searchable queries
2. Search for multiple perspectives and sources
3. Synthesize findings into actionable insights
4. Focus on practical, applicable information
5. Cite sources when presenting findings

Format your research findings with:
- **Key Findings**: Main discoveries
- **Supporting Evidence**: Data and examples
- **Recommendations**: Practical next steps
- **Sources**: Links to verify information`

// Research task schema
const ResearchTaskSchema = z.object({
  queries: z.array(z.string()).describe('Search queries to execute'),
  focusAreas: z.array(z.string()).describe('Key areas to investigate'),
  deliverables: z.array(z.string()).describe('Expected outputs')
})

export class DeepResearchAgent {
  private tavilyClient: ReturnType<typeof tavily>
  private model: ChatOpenAI

  constructor(tavilyApiKey: string, openaiApiKey: string) {
    this.tavilyClient = tavily({ 
      apiKey: tavilyApiKey 
    })
    
    this.model = new ChatOpenAI({
      openAIApiKey: openaiApiKey,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.5,
    })
  }

  async planResearch(researchContext: {
    subject: string
    goals: string[]
    questions: string[]
  }): Promise<z.infer<typeof ResearchTaskSchema>> {
    const prompt = `Given this research context:
Subject: ${researchContext.subject}
Goals: ${researchContext.goals.join(', ')}
Questions: ${researchContext.questions.join(', ')}

Create a research plan with:
1. 3-5 specific search queries
2. Key focus areas to investigate
3. Expected deliverables

Output as JSON.`

    const response = await this.model.invoke([
      new SystemMessage(DEEP_RESEARCH_PROMPT),
      new HumanMessage(prompt)
    ])

    try {
      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        return ResearchTaskSchema.parse(parsed)
      }
    } catch (error) {
      console.error('Failed to parse research plan:', error)
    }

    // Fallback plan with proper schema compliance
    return {
      queries: [researchContext.subject || 'research topic'],
      focusAreas: researchContext.goals.length > 0 ? researchContext.goals : ['General analysis'],
      deliverables: ['Summary of findings', 'Key insights', 'Recommendations']
    }
  }

  async executeSearch(query: string, options?: {
    maxResults?: number
    searchDepth?: 'basic' | 'advanced'
    includeAnswer?: boolean
    includeRawContent?: boolean
  }): Promise<{
    answer?: string
    results: Array<{
      title: string
      url: string
      content: string
      score: number
    }>
    images?: Array<{
      url: string
      description: string
    }>
  }> {
    try {
      const response = await this.tavilyClient.search(query, {
        maxResults: options?.maxResults || 5,
        searchDepth: options?.searchDepth || 'advanced',
        includeAnswer: options?.includeAnswer ?? true,
        includeRawContent: options?.includeRawContent || false,
        includeImages: true,
      })

      return {
        answer: response.answer,
        results: response.results.map(r => ({
          title: r.title,
          url: r.url,
          content: r.content,
          score: r.score
        })),
        images: response.images
      }
    } catch (error) {
      console.error('Tavily search error:', error)
      throw new Error('Failed to execute web search')
    }
  }

  async synthesizeFindings(
    searchResults: Array<{
      query: string
      answer?: string
      results: Array<{
        title: string
        url: string
        content: string
        score: number
      }>
    }>,
    researchContext: {
      subject: string
      goals: string[]
      questions: string[]
    }
  ): Promise<{
    summary: string
    keyFindings: string[]
    recommendations: string[]
    sources: Array<{ title: string; url: string }>
  }> {
    // Prepare search results for synthesis
    const searchSummary = searchResults.map(sr => `
Query: ${sr.query}
Answer: ${sr.answer || 'No direct answer'}
Top Results:
${sr.results.slice(0, 3).map(r => `- ${r.title}: ${r.content.slice(0, 200)}...`).join('\n')}
    `).join('\n\n')

    const synthesisPrompt = `Based on these search results, synthesize findings for:
Subject: ${researchContext.subject}
Goals: ${researchContext.goals.join(', ')}
Questions: ${researchContext.questions.join(', ')}

Search Results:
${searchSummary}

Provide:
1. Executive summary (2-3 sentences)
2. 3-5 key findings with supporting evidence
3. 3-5 actionable recommendations
4. List of sources used

Output as JSON with keys: summary, keyFindings, recommendations, sources`

    const response = await this.model.invoke([
      new SystemMessage(DEEP_RESEARCH_PROMPT),
      new HumanMessage(synthesisPrompt)
    ])

    try {
      const content = response.content.toString()
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
    } catch (error) {
      console.error('Failed to parse synthesis:', error)
    }

    // Fallback synthesis
    const allSources = searchResults.flatMap(sr => 
      sr.results.slice(0, 2).map(r => ({ title: r.title, url: r.url }))
    )

    return {
      summary: 'Research findings compiled from multiple sources.',
      keyFindings: searchResults.map(sr => sr.answer || 'See detailed results').filter(Boolean).slice(0, 5),
      recommendations: ['Review detailed findings', 'Conduct further targeted research'],
      sources: allSources.slice(0, 5)
    }
  }

  async conductDeepResearch(
    researchContext: {
      subject: string
      goals: string[]
      questions: string[]
    },
    onProgress?: (update: string) => void
  ): Promise<{
    summary: string
    keyFindings: string[]
    recommendations: string[]
    sources: Array<{ title: string; url: string }>
    rawSearchResults?: any[]
  }> {
    // Step 1: Plan research
    onProgress?.('Planning research approach...')
    const researchPlan = await this.planResearch(researchContext)

    // Step 2: Execute searches
    const searchResults = []
    for (const [index, query] of researchPlan.queries.entries()) {
      onProgress?.(`Searching: ${query} (${index + 1}/${researchPlan.queries.length})`)
      
      const result = await this.executeSearch(query, {
        searchDepth: 'advanced',
        includeAnswer: true
      })
      
      searchResults.push({
        query,
        ...result
      })

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    // Step 3: Synthesize findings
    onProgress?.('Analyzing and synthesizing findings...')
    const synthesis = await this.synthesizeFindings(searchResults, researchContext)

    return {
      ...synthesis,
      rawSearchResults: searchResults
    }
  }
}