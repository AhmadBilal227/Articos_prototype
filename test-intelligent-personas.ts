import 'dotenv/config'
import { ConversationOrchestrator } from './lib/agents/orchestrator'
import { ResearchContextSchema } from './lib/agents/types'

async function testIntelligentPersonaGeneration() {
  const openaiApiKey = process.env.OPENAI_API_KEY
  const tavilyApiKey = process.env.TAVILY_API_KEY

  if (!openaiApiKey || !tavilyApiKey) {
    console.error('Missing API keys. Please set OPENAI_API_KEY and TAVILY_API_KEY in .env')
    process.exit(1)
  }

  const orchestrator = new ConversationOrchestrator(openaiApiKey, tavilyApiKey)

  console.log('\n=== Testing Intelligent Persona Generation ===\n')

  // Test case 1: Articos - User Testing Platform
  console.log('Test Case 1: Articos (User Testing Platform)')
  console.log('--------------------------------------------')
  
  const articosContext = ResearchContextSchema.parse({
    researchType: 'landing-page-url',
    researchSubject: 'Articos',
    websiteUrl: 'https://articos.ai',
    researchGoals: ['Understand target users', 'Identify key personas'],
    targetAudience: 'Businesses seeking user testing solutions',
    domainContext: 'AI-first user testing platform that provides quick insights'
  })

  const articosState = {
    phase: 'awaiting_comprehensive_response' as const,
    context: articosContext,
    conversationHistory: [],
    lastUserInput: 'https://articos.ai',
    clarificationAttempts: 0
  }

  try {
    const result = await orchestrator.processMessage('https://articos.ai', articosState)
    
    if (result.response.personas) {
      console.log('\nGenerated Personas:')
      result.response.personas.forEach((persona: any, index: number) => {
        console.log(`\n${index + 1}. ${persona.role}`)
        console.log(`   Relevance: ${persona.relevance}`)
        console.log(`   Primary: ${persona.preSelected ? 'Yes' : 'No'}`)
        if (persona.userJourney) {
          console.log(`   Journey: ${persona.userJourney}`)
        }
        if (persona.needsSolved) {
          console.log(`   Needs: ${persona.needsSolved}`)
        }
      })

      // Check attributes
      const firstPersona = result.response.personas[0]
      if (firstPersona.attributes) {
        console.log('\n\nContext-Specific Attributes:')
        firstPersona.attributes
          .filter((attr: any) => !attr.isCore)
          .forEach((attr: any) => {
            console.log(`\n- ${attr.name} (${attr.category})`)
            if (attr.description) console.log(`  Description: ${attr.description}`)
            if (attr.rationale) console.log(`  Rationale: ${attr.rationale}`)
            if (attr.exampleValues) console.log(`  Examples: ${attr.exampleValues.join(', ')}`)
          })
      }
    }
  } catch (error) {
    console.error('Error:', error)
  }

  // Test case 2: Stripe (Payment Processing)
  console.log('\n\n\nTest Case 2: Stripe (Payment Processing)')
  console.log('----------------------------------------')
  
  const stripeContext = ResearchContextSchema.parse({
    researchType: 'competitive-analysis',
    researchSubject: 'Stripe',
    researchGoals: ['Understand user segments', 'Identify decision makers'],
    domainContext: 'Payment processing and financial infrastructure platform'
  })

  const stripeState = {
    phase: 'context_gathering' as const,
    context: stripeContext,
    conversationHistory: [],
    lastUserInput: 'done',
    clarificationAttempts: 0
  }

  try {
    const result = await orchestrator.processMessage('done', stripeState)
    
    if (result.response.personas) {
      console.log('\nGenerated Personas:')
      result.response.personas.slice(0, 5).forEach((persona: any, index: number) => {
        console.log(`\n${index + 1}. ${persona.role}`)
        console.log(`   Relevance: ${persona.relevance}`)
        console.log(`   Primary: ${persona.preSelected ? 'Yes' : 'No'}`)
      })
    }
  } catch (error) {
    console.error('Error:', error)
  }
}

// Run the test
testIntelligentPersonaGeneration().then(() => {
  console.log('\n\n=== Test Complete ===')
  process.exit(0)
}).catch(error => {
  console.error('Test failed:', error)
  process.exit(1)
})