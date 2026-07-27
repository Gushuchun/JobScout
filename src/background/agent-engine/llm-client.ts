// ============================================================
// LLM Client — OpenAI-compatible API with SSE streaming support
// Supports: DeepSeek, OpenAI, Zhipu GLM
// ============================================================

import type { ChatMessage, LLMConfig, ToolDefinition } from '../../shared/types';
import { generateId } from '../../shared/utils';

// ---- Non-streaming Call ----

interface LLMResponse {
  content: string;
  toolCalls?: {
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  }[];
}

export async function callLLM(
  config: LLMConfig,
  messages: ChatMessage[],
  tools?: ToolDefinition[],
): Promise<LLMResponse> {
  const body: Record<string, unknown> = {
    model: config.model,
    messages: messages.map(m => ({
      role: m.role,
      content: m.content,
      ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
      ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
    })),
    temperature: config.temperature ?? 0.3,
  };

  if (tools && tools.length > 0) {
    body.tools = tools.map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
    body.tool_choice = 'auto';
  }

  const resp = await fetch(config.baseUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`LLM API error ${resp.status}: ${errText}`);
  }

  const data = await resp.json();
  const choice = data.choices?.[0];
  const msg = choice?.message;

  // Check for tool calls
  if (msg?.tool_calls?.length) {
    return {
      content: msg.content || '',
      toolCalls: msg.tool_calls.map((tc: any) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: JSON.parse(tc.function.arguments),
      })),
    };
  }

  return { content: msg?.content || '' };
}

// ---- Streaming Call (SSE) ----

export interface StreamEvent {
  type: 'token' | 'reasoning' | 'tool_call' | 'done' | 'error';
  content?: string;
  toolCall?: {
    id: string;
    name: string;
    arguments: string; // accumulated JSON string
  };
  error?: string;
}

export async function* callLLMStream(
  config: LLMConfig,
  messages: ChatMessage[],
  tools?: ToolDefinition[],
): AsyncGenerator<StreamEvent> {
  const body: Record<string, unknown> = {
    model: config.model,
    messages: messages.map(m => ({
      role: m.role,
      content: m.content,
      ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
    })),
    temperature: config.temperature ?? 0.3,
    stream: true,
  };

  if (tools && tools.length > 0) {
    body.tools = tools.map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
    body.tool_choice = 'auto';
  }

  const resp = await fetch(config.baseUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    yield { type: 'error', error: `LLM API error ${resp.status}: ${errText}` };
    return;
  }

  const reader = resp.body?.getReader();
  if (!reader) {
    yield { type: 'error', error: 'No response body' };
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';
  const toolCalls: Map<number, { id: string; name: string; arguments: string }> = new Map();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const jsonStr = trimmed.slice(6);
        if (jsonStr === '[DONE]') {
          yield { type: 'done' };
          return;
        }

        try {
          const chunk = JSON.parse(jsonStr);
          const delta = chunk.choices?.[0]?.delta;

          if (!delta) continue;

          // DeepSeek reasoning_content (thinking tokens)
          if (delta.reasoning_content) {
            yield { type: 'reasoning', content: delta.reasoning_content };
          }

          // Tool calls in stream
          if (delta.tool_calls) {
            for (const tc of delta.tool_calls) {
              const idx = tc.index ?? 0;
              if (!toolCalls.has(idx)) {
                toolCalls.set(idx, {
                  id: tc.id || generateId(),
                  name: tc.function?.name || '',
                  arguments: '',
                });
              }
              const existing = toolCalls.get(idx)!;
              if (tc.id) existing.id = tc.id;
              if (tc.function?.name) existing.name = tc.function.name;
              if (tc.function?.arguments) existing.arguments += tc.function.arguments;
            }
          }

          // Content token
          if (delta.content) {
            yield { type: 'token', content: delta.content };
          }
        } catch {
          // skip invalid JSON lines
        }
      }
    }

    // Emit accumulated tool calls
    if (toolCalls.size > 0) {
      for (const tc of toolCalls.values()) {
        yield { type: 'tool_call', toolCall: tc };
      }
    }

    yield { type: 'done' };
  } finally {
    reader.releaseLock();
  }
}
