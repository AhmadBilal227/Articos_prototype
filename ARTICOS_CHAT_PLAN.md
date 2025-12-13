# Articos Chat Experience - Detailed Implementation Plan

## Overview
Articos is an AI-powered platform for conducting user research through interviews and landing page testing. The chat interface will guide users through structured research workflows based on their selected use case.

## Core Use Cases

### 1. Interview Research
- **Discovery Research**: Explore user needs and pain points
- **Problem Validation**: Validate specific problems with target users
- **Solution Validation**: Test proposed solutions with users

### 2. Landing Page Testing
- **Start with a URL**: Analyze existing landing pages
- **Upload a Screenshot**: Test landing page mockups/designs

## Technical Architecture

### 1. Environment Configuration
```env
# .env.local
OPENAI_API_KEY=your-api-key-here
```

### 2. API Service Layer (`/lib/openai-service.ts`)
- OpenAI client initialization
- Chat completion with streaming
- Error handling and retries
- Token usage tracking

### 3. Chat State Management
```typescript
interface ChatState {
  messages: Message[]
  isLoading: boolean
  error: string | null
  useCase: UseCase
  researchContext: ResearchContext
}

interface ResearchContext {
  type: 'interview' | 'landing-page'
  subType: string
  projectDetails?: string
  targetAudience?: string
  researchGoals?: string[]
}
```

### 4. Conversation Flow

#### Interview Flow:
1. **Initial Context Gathering**
   - "What product/service are you researching?"
   - "Who is your target audience?"
   - "What are your main research goals?"

2. **Interview Guide Generation**
   - AI generates customized interview questions
   - Questions based on use case (Discovery/Problem/Solution)
   - Structured sections (warm-up, main, wrap-up)

3. **Interview Simulation**
   - Option to practice with AI role-playing as user
   - Real-time feedback on question quality
   - Suggestions for follow-up questions

4. **Analysis & Insights**
   - Upload interview recordings/transcripts
   - AI-powered analysis and pattern recognition
   - Key insights and recommendations

#### Landing Page Flow:
1. **Page Input**
   - Enter URL or upload screenshot
   - AI analyzes current page structure

2. **Testing Setup**
   - Define testing goals
   - Specify target audience
   - Select metrics to evaluate

3. **Feedback Collection**
   - AI generates user feedback scenarios
   - Simulates different user personas
   - Provides detailed critique

4. **Improvement Suggestions**
   - Specific recommendations
   - A/B testing ideas
   - Priority matrix for changes

## Implementation Details

### 1. OpenAI Integration (`/lib/openai-service.ts`)
```typescript
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function createChatCompletion({
  messages,
  onStream,
  useCase,
}: {
  messages: OpenAI.Chat.ChatCompletionMessageParam[]
  onStream?: (chunk: string) => void
  useCase: string
}) {
  const systemPrompt = getSystemPrompt(useCase)
  
  const stream = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ],
    stream: true,
    temperature: 0.7,
    max_tokens: 2000,
  })

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content
    if (content && onStream) {
      onStream(content)
    }
  }
}
```

### 2. API Route Handler (`/app/api/chat/route.ts`)
```typescript
export async function POST(req: Request) {
  const { messages, useCase } = await req.json()
  
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      await createChatCompletion({
        messages,
        useCase,
        onStream: (chunk) => {
          controller.enqueue(encoder.encode(chunk))
        }
      })
      controller.close()
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
```

### 3. System Prompts by Use Case

#### Discovery Research Prompt:
```
You are an expert UX researcher helping users conduct discovery interviews. 
Your goal is to help uncover user needs, pain points, and behaviors.

Guidelines:
- Ask open-ended questions
- Encourage users to share stories
- Avoid leading questions
- Focus on understanding 'why'
- Help identify patterns and insights
```

#### Problem Validation Prompt:
```
You are an expert at validating product problems through user research.
Help users confirm whether their identified problems are real and worth solving.

Guidelines:
- Probe for problem severity
- Understand current solutions/workarounds
- Quantify impact and frequency
- Validate willingness to pay
- Identify must-have vs nice-to-have
```

#### Landing Page Testing Prompt:
```
You are an expert in conversion optimization and landing page design.
Analyze pages for clarity, persuasiveness, and user experience.

Guidelines:
- Evaluate value proposition clarity
- Assess visual hierarchy
- Check for friction points
- Review social proof elements
- Suggest A/B test ideas
```

### 4. Chat UI Enhancements

#### Message Types:
- **User messages**: Right-aligned, dark background
- **AI messages**: Left-aligned, transparent
- **System messages**: Centered, muted (for status updates)
- **Interactive cards**: For presenting options/choices

#### Rich Interactions:
- Suggested questions/prompts
- Quick action buttons
- File upload for screenshots/transcripts
- Copy/export functionality
- Conversation branching

#### Visual Feedback:
- Typing indicators
- Loading skeletons
- Progress indicators for multi-step flows
- Success/error states

### 5. Local Storage Schema
```typescript
interface StoredConversation {
  id: string
  title: string
  useCase: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
  metadata: {
    projectName?: string
    researchGoals?: string[]
    insights?: string[]
  }
}
```

### 6. Error Handling
- API key validation
- Rate limiting handling
- Network error recovery
- Graceful degradation
- User-friendly error messages

### 7. Security Considerations
- API key stored server-side only
- Request validation
- Rate limiting per session
- No sensitive data in local storage
- CORS configuration

## Next Steps
1. Set up environment variables
2. Implement OpenAI service layer
3. Create API route handler
4. Update chat UI with real API calls
5. Add streaming response handling
6. Implement use case-specific prompts
7. Add error handling and loading states
8. Test all conversation flows