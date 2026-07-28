import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { runAgent, runAgentStream } from './engine';
import type { AgentConfig } from './engine';
import type { LLMConfig, ToolDefinition } from '../../shared/types';

// Mock the entire llm-client module
vi.mock('./llm-client', () => ({
  callLLM: vi.fn(),
  callLLMStream: vi.fn(),
}));

import { callLLM, callLLMStream } from './llm-client';

const mockLLMConfig: LLMConfig = {
  provider: 'test-provider',
  apiKey: 'test-key',
  baseUrl: 'https://api.test.com/v1/chat/completions',
  model: 'test-model',
  temperature: 0.3,
  isActive: true,
};

const echoTool: ToolDefinition = {
  name: 'echo',
  description: 'Echoes the input',
  parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  execute: async (args) => JSON.stringify({ echoed: args.text }),
};

// ---- runAgent (non-streaming) ----

describe('runAgent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns LLM content directly when no tool calls', async () => {
    vi.mocked(callLLM).mockResolvedValueOnce({ content: 'Final answer' });

    const config: AgentConfig = {
      name: 'test',
      systemPrompt: 'You are a tester',
      userPromptTemplate: 'Question: {q}',
      tools: [],
      maxToolIterations: 0,
    };

    const result = await runAgent(config, { q: 'hello' }, mockLLMConfig);
    expect(result).toBe('Final answer');
    expect(callLLM).toHaveBeenCalledTimes(1);
  });

  it('executes tool calls and loops', async () => {
    vi.mocked(callLLM)
      .mockResolvedValueOnce({
        content: '',
        toolCalls: [{ id: 't1', name: 'echo', arguments: { text: 'hello' } }],
      })
      .mockResolvedValueOnce({ content: 'After tool result' });

    const config: AgentConfig = {
      name: 'test',
      systemPrompt: 'You are a tester',
      userPromptTemplate: 'q: {q}',
      tools: [echoTool],
      maxToolIterations: 3,
    };

    const result = await runAgent(config, { q: 'hi' }, mockLLMConfig);
    expect(result).toBe('After tool result');
    expect(callLLM).toHaveBeenCalledTimes(2);
  });

  it('returns empty content when max iterations reached', async () => {
    vi.mocked(callLLM).mockResolvedValue({
      content: '',
      toolCalls: [{ id: 't1', name: 'echo', arguments: { text: 'x' } }],
    });

    const config: AgentConfig = {
      name: 'test',
      systemPrompt: 'S',
      userPromptTemplate: '{q}',
      tools: [echoTool],
      maxToolIterations: 1,
    };

    // After max iterations, engine returns whatever content it got (even empty)
    const result = await runAgent(config, { q: 'hi' }, mockLLMConfig);
    expect(result).toBeDefined();
  });

  it('fills template variables in user prompt', async () => {
    vi.mocked(callLLM).mockResolvedValueOnce({ content: 'OK' });

    const config: AgentConfig = {
      name: 'test',
      systemPrompt: 'SYS',
      userPromptTemplate: 'Name: {name}, Age: {age}',
      tools: [],
      maxToolIterations: 0,
    };

    await runAgent(config, { name: 'Bob', age: 30 }, mockLLMConfig);
    const calls = vi.mocked(callLLM).mock.calls;
    const messages = calls[0][1];
    expect(messages[1].content).toBe('Name: Bob, Age: 30');
  });
});

// ---- runAgentStream ----

describe('runAgentStream', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('yields token events and done', async () => {
    vi.mocked(callLLMStream).mockImplementation(async function* () {
      yield { type: 'token', content: 'Hello' };
      yield { type: 'token', content: ' World' };
      yield { type: 'done' };
    });

    const config: AgentConfig = {
      name: 'test',
      systemPrompt: 'S',
      userPromptTemplate: '{q}',
      tools: [],
      maxToolIterations: 0,
      streaming: true,
    };

    const events: any[] = [];
    for await (const evt of runAgentStream(config, { q: 'hi' }, mockLLMConfig)) {
      events.push(evt);
    }

    expect(events[0]).toEqual({ type: 'token', content: 'Hello' });
    expect(events[1]).toEqual({ type: 'token', content: ' World' });
    expect(events[2]).toEqual({ type: 'done' });
  });

  it('passes reasoning events through', async () => {
    vi.mocked(callLLMStream).mockImplementation(async function* () {
      yield { type: 'reasoning', content: 'Let me think...' };
      yield { type: 'token', content: 'Answer' };
      yield { type: 'done' };
    });

    const config: AgentConfig = {
      name: 'test',
      systemPrompt: 'S',
      userPromptTemplate: '{q}',
      tools: [],
      maxToolIterations: 0,
    };

    const events: any[] = [];
    for await (const evt of runAgentStream(config, { q: 'hi' }, mockLLMConfig)) {
      events.push(evt);
    }

    expect(events[0]).toEqual({ type: 'reasoning', content: 'Let me think...' });
  });
});
