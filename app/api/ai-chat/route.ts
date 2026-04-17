import { NextRequest, NextResponse } from 'next/server'
import { groq, isGroqAvailable, GROQ_CONFIG, SYSTEM_PROMPT } from '@/lib/groq'
import { AI_TOOLS, executeAITool } from '@/lib/ai-tools'
import type { ChatCompletionMessageParam, ChatCompletionToolChoiceOption } from 'groq-sdk/resources/chat/completions'

// ─── Types ──────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  tool_calls?: Array<{
    id: string
    type: 'function'
    function: {
      name: string
      arguments: string
    }
  }>
  tool_call_id?: string
  name?: string
}

interface ChatRequest {
  messages: ChatMessage[]
  stream?: boolean
}

interface ChatResponse {
  success: boolean
  message?: string
  tool_calls?: Array<{
    id: string
    name: string
    arguments: Record<string, unknown>
    result: unknown
  }>
  error?: string
}

// ─── AI Chat Endpoint ───────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse<ChatResponse>> {
  try {
    // Check Groq availability
    if (!isGroqAvailable() || !groq) {
      return NextResponse.json({
        success: false,
        error: 'AI service not configured. Please add GROQ_API_KEY to environment variables.',
      }, { status: 503 })
    }

    // Parse request body
    const body: ChatRequest = await request.json()
    const { messages } = body

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Invalid request: messages array is required',
      }, { status: 400 })
    }

    // Prepare messages for Groq
    const groqMessages: ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages.map((msg) => ({
        role: msg.role,
        content: msg.content || '',
        tool_calls: msg.tool_calls,
        tool_call_id: msg.tool_call_id,
        name: msg.name,
      })) as ChatCompletionMessageParam[],
    ]

    console.log('[AI Chat] Processing request with', messages.length, 'messages')

    // Call Groq with function calling
    const completion = await groq.chat.completions.create({
      model: GROQ_CONFIG.model,
      messages: groqMessages,
      tools: AI_TOOLS,
      tool_choice: 'auto' as ChatCompletionToolChoiceOption,
      temperature: GROQ_CONFIG.temperature,
      max_tokens: GROQ_CONFIG.maxTokens,
      top_p: GROQ_CONFIG.topP,
    })

    const choice = completion.choices[0]
    if (!choice) {
      return NextResponse.json({
        success: false,
        error: 'No response from AI',
      }, { status: 500 })
    }

    const responseMessage = choice.message

    // Check if AI wants to call tools
    if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
      console.log('[AI Chat] AI requested', responseMessage.tool_calls.length, 'tool calls')

      // Execute all tool calls in parallel
      const toolResults = await Promise.all(
        responseMessage.tool_calls.map(async (toolCall) => {
          const functionName = toolCall.function.name
          const functionArgs = JSON.parse(toolCall.function.arguments)

          console.log(`[AI Chat] Executing tool: ${functionName}`)

          const result = await executeAITool(functionName, functionArgs)

          return {
            id: toolCall.id,
            name: functionName,
            arguments: functionArgs,
            result: result.data || { error: result.error },
          }
        })
      )

      // Prepare tool messages for the next completion
      const toolMessages: ChatCompletionMessageParam[] = [
        ...groqMessages,
        {
          role: 'assistant',
          content: responseMessage.content || null,
          tool_calls: responseMessage.tool_calls.map((tc) => ({
            id: tc.id,
            type: tc.type,
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          })),
        },
        ...toolResults.map((tr) => ({
          role: 'tool' as const,
          tool_call_id: tr.id,
          name: tr.name,
          content: JSON.stringify(tr.result),
        })),
      ]

      // Get final response with tool results
      const finalCompletion = await groq.chat.completions.create({
        model: GROQ_CONFIG.model,
        messages: toolMessages,
        temperature: GROQ_CONFIG.temperature,
        max_tokens: GROQ_CONFIG.maxTokens,
      })

      const finalMessage = finalCompletion.choices[0]?.message
      if (!finalMessage) {
        return NextResponse.json({
          success: false,
          error: 'No final response from AI',
        }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: finalMessage.content || 'No response',
        tool_calls: toolResults,
      })
    }

    // No tool calls - just return the AI response
    return NextResponse.json({
      success: true,
      message: responseMessage.content || 'No response',
    })

  } catch (error) {
    console.error('[AI Chat] Error:', error)
    
    // Handle specific Groq errors
    if (error instanceof Error) {
      if (error.message.includes('rate limit')) {
        return NextResponse.json({
          success: false,
          error: 'Rate limit exceeded. Please try again in a moment.',
        }, { status: 429 })
      }

      if (error.message.includes('timeout')) {
        return NextResponse.json({
          success: false,
          error: 'Request timed out. Please try again.',
        }, { status: 504 })
      }
    }

    return NextResponse.json({
      success: false,
      error: 'An error occurred while processing your request',
    }, { status: 500 })
  }
}

// ─── Health Check ───────────────────────────────────────────────────────────

export async function GET() {
  return NextResponse.json({
    service: 'FlightRiskRadar AI Chat',
    status: isGroqAvailable() ? 'available' : 'unavailable',
    model: GROQ_CONFIG.model,
    tools: AI_TOOLS.length,
  })
}
