import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { getUseCaseFromMessage, SYSTEM_PROMPTS, type ChatMessage, type UseCase } from '@/lib/chat-utils'

export const runtime = 'edge'

export async function POST(request: NextRequest) {
  try {
    const { messages, useCase: providedUseCase } = await request.json()

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      )
    }

    // Initialize OpenAI client with API key
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    // Determine use case from first message if not provided
    const useCase: UseCase = providedUseCase || getUseCaseFromMessage(messages[0].content)

    // Get the appropriate system prompt
    const systemPrompt = SYSTEM_PROMPTS[useCase]
    if (!systemPrompt) {
      return NextResponse.json(
        { error: `Invalid use case: ${useCase}` },
        { status: 400 }
      )
    }

    // Prepare messages with system prompt
    const allMessages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages
    ]

    // Create a TransformStream for streaming response
    const encoder = new TextEncoder()
    const stream = new TransformStream()
    const writer = stream.writable.getWriter()

    // Start the chat completion in the background
    const streamChat = async () => {
      try {
        const completion = await openai.chat.completions.create({
          model: 'gpt-4-turbo-preview',
          messages: allMessages as OpenAI.Chat.ChatCompletionMessageParam[],
          stream: true,
          temperature: 0.7,
          max_tokens: 2000,
        })

        for await (const chunk of completion) {
          const content = chunk.choices[0]?.delta?.content || ''
          if (content) {
            await writer.write(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`))
          }
        }

        await writer.write(encoder.encode(`data: [DONE]\n\n`))
      } catch (error) {
        console.error('OpenAI streaming error:', error)
        try {
          await writer.write(encoder.encode(`data: ${JSON.stringify({ error: error instanceof Error ? error.message : 'Stream error' })}\n\n`))
        } catch (writeError) {
          // Writer might be closed already
          console.error('Failed to write error:', writeError)
        }
      } finally {
        try {
          await writer.close()
        } catch (closeError) {
          // Writer might be closed already
          console.error('Failed to close writer:', closeError)
        }
      }
    }

    // Start streaming in the background
    streamChat()

    return new Response(stream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}