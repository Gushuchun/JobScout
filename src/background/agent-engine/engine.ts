// ============================================================
// Agent Engine — ReAct loop implementation
// Replaces Python's LangGraph create_react_agent
// ============================================================

import type { ChatMessage, LLMConfig, ToolDefinition } from '../../shared/types';
import { callLLM, callLLMStream, type StreamEvent } from './llm-client';
import { executeTool } from './tool-executor';
import { fillTemplate } from '../../shared/utils';

// ---- Agent Configuration ----

/**
 * Configuration for a ReAct agent instance.
 *
 * Defines the agent's identity, its instruction prompts, the tools it can use,
 * and behavioral parameters like temperature and iteration limits.
 */
export interface AgentConfig {
  /** Human-readable name for the agent (e.g., "Email Composer", "Resume Analyzer"). */
  name: string;
  /** System prompt that sets the agent's role, tone, and behavioral constraints. */
  systemPrompt: string;
  /** Template for the user message, with `{{placeholder}}` variables filled from `input`. */
  userPromptTemplate: string;
  /** Tool definitions the agent may invoke during the ReAct loop. */
  tools: ToolDefinition[];
  /** LLM sampling temperature (0–2). Higher values produce more creative output. */
  temperature?: number;
  /**
   * Maximum number of tool-calling iterations before the agent is forced to
   * produce a final answer. Defaults to 3 (non-streaming) or 2 (streaming).
   */
  maxToolIterations?: number;
  /** Whether the agent should run in streaming mode via `runAgentStream`. */
  streaming?: boolean;
}

// ---- Non-streaming Run (for structured output agents) ----

/**
 * Executes a single agent run in non-streaming mode using the ReAct loop.
 *
 * Builds the initial message list from the configured prompts, then iteratively
 * calls the LLM. When the LLM returns tool calls, each tool is executed and its
 * result is appended to the conversation. On the final iteration tools are
 * withheld so the LLM is forced to produce a text-only answer.
 *
 * @param config   - Agent identity, prompts, tools, and iteration settings.
 * @param input    - Key-value pairs used to interpolate `userPromptTemplate`.
 * @param llmConfig - Credentials and model selection for the LLM API.
 * @returns The final text content produced by the LLM.
 * @throws If the agent exhausts all allowed iterations without returning a
 *         non-tool-call response.
 */
export async function runAgent(
  config: AgentConfig,
  input: Record<string, unknown>,
  llmConfig: LLMConfig,
): Promise<string> {
  const messages: ChatMessage[] = [
    { role: 'system', content: config.systemPrompt },
    { role: 'user', content: fillTemplate(config.userPromptTemplate, input) },
  ];

  const maxIter = config.maxToolIterations ?? 3;

  for (let i = 0; i <= maxIter; i++) {
    const tools = i < maxIter ? config.tools : []; // Last iteration: no tools, force final answer
    const response = await callLLM(llmConfig, messages, tools.length > 0 ? tools : undefined);

    // Tool calls received
    if (response.toolCalls?.length && i < maxIter) {
      messages.push({
        role: 'assistant',
        content: response.content || '',
        tool_calls: response.toolCalls.map((tc) => ({
          id: tc.id,
          type: 'function' as const,
          function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
        })),
      });

      for (const tc of response.toolCalls) {
        const result = await executeTool(tc.name, tc.arguments);
        messages.push({
          role: 'tool',
          content: result,
          tool_call_id: tc.id,
        });
      }
      continue;
    }

    // Final response (no tool calls or max iterations reached)
    return response.content;
  }

  throw new Error('Agent exceeded max iterations without producing a result');
}

// ---- Streaming Run (for streaming output agents like resume_analyzer) ----

/**
 * Executes a single agent run in streaming mode using the ReAct loop.
 *
 * Like {@link runAgent} but yields {@link StreamEvent} objects as they arrive
 * from the LLM, allowing the caller to render tokens, reasoning blocks, and
 * tool-call notifications in real time. When a tool call is detected the tool
 * is executed immediately and its result is appended to the conversation before
 * resuming the stream.
 *
 * Yields `'token'` events for incremental output, `'tool_call'` events when
 * the LLM requests a tool, `'reasoning'` events for chain-of-thought content,
 * `'error'` events on failure, and a final `'done'` event when the run
 * completes.
 *
 * @param config   - Agent identity, prompts, tools, and iteration settings.
 * @param input    - Key-value pairs used to interpolate `userPromptTemplate`.
 * @param llmConfig - Credentials and model selection for the LLM API.
 * @returns An async generator that yields {@link StreamEvent} objects
 *          throughout the agent's execution.
 */
export async function* runAgentStream(
  config: AgentConfig,
  input: Record<string, unknown>,
  llmConfig: LLMConfig,
): AsyncGenerator<StreamEvent> {
  const messages: ChatMessage[] = [
    { role: 'system', content: config.systemPrompt },
    { role: 'user', content: fillTemplate(config.userPromptTemplate, input) },
  ];

  const maxIter = config.maxToolIterations ?? 2;
  let fullContent = '';

  for (let i = 0; i <= maxIter; i++) {
    const tools = i < maxIter ? config.tools : [];
    let hasToolCall = false;

    for await (const event of callLLMStream(
      llmConfig,
      messages,
      tools.length > 0 ? tools : undefined,
    )) {
      if (event.type === 'error') {
        yield event;
        return;
      }

      if (event.type === 'token') {
        fullContent += event.content;
        yield { type: 'token', content: event.content };
      }

      if (event.type === 'reasoning') {
        yield { type: 'reasoning', content: event.content };
      }

      if (event.type === 'tool_call' && event.toolCall && i < maxIter) {
        hasToolCall = true;

        yield {
          type: 'tool_call',
          toolCall: event.toolCall,
        };

        // Execute the tool
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(event.toolCall.arguments);
        } catch {
          /* keep empty args */
        }

        const toolResult = await executeTool(event.toolCall.name, args);

        // Add assistant message with tool call
        messages.push({
          role: 'assistant',
          content: fullContent || '',
          tool_calls: [
            {
              id: event.toolCall.id,
              type: 'function',
              function: { name: event.toolCall.name, arguments: event.toolCall.arguments },
            },
          ],
        });

        // Add tool result
        messages.push({
          role: 'tool',
          content: toolResult,
          tool_call_id: event.toolCall.id,
        });

        fullContent = '';
      }

      if (event.type === 'done' && !hasToolCall) {
        yield { type: 'done' };
        return;
      }
    }
  }

  yield { type: 'done' };
}
