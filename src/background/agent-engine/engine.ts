// ============================================================
// Agent Engine — ReAct loop implementation
// Replaces Python's LangGraph create_react_agent
// ============================================================

import type { ChatMessage, LLMConfig, ToolDefinition } from '../../shared/types';
import { callLLM, callLLMStream, type StreamEvent } from './llm-client';
import { executeTool } from './tool-executor';
import { fillTemplate } from '../../shared/utils';

// ---- Agent Configuration ----

export interface AgentConfig {
  name: string;
  systemPrompt: string;
  userPromptTemplate: string;
  tools: ToolDefinition[];
  temperature?: number;
  maxToolIterations?: number;
  streaming?: boolean;
}

// ---- Non-streaming Run (for structured output agents) ----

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
        tool_calls: response.toolCalls.map(tc => ({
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

    for await (const event of callLLMStream(llmConfig, messages, tools.length > 0 ? tools : undefined)) {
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
        } catch { /* keep empty args */ }

        const toolResult = await executeTool(event.toolCall.name, args);

        // Add assistant message with tool call
        messages.push({
          role: 'assistant',
          content: fullContent || '',
          tool_calls: [{
            id: event.toolCall.id,
            type: 'function',
            function: { name: event.toolCall.name, arguments: event.toolCall.arguments },
          }],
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
