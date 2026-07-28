import { describe, it, expect, beforeEach } from 'vitest';
import { registerTool, executeTool, getAllTools, getTool } from './tool-executor';
import type { ToolDefinition } from '../../shared/types';

const weatherTool: ToolDefinition = {
  name: 'get_weather',
  description: 'Get weather by city',
  parameters: {
    type: 'object',
    properties: { city: { type: 'string' } },
    required: ['city'],
  },
  execute: async (args) => JSON.stringify({ city: args.city, temp: 25 }),
};

const failingTool: ToolDefinition = {
  name: 'failing_tool',
  description: 'Always fails',
  parameters: {},
  execute: async () => {
    throw new Error('Boom');
  },
};

describe('tool-executor', () => {
  beforeEach(() => {
    // Clear registry before each test
    // We do this by re-registering tools we want to test
  });

  it('registers and retrieves a tool', () => {
    registerTool(weatherTool);
    const tool = getTool('get_weather');
    expect(tool).toBeDefined();
    expect(tool!.name).toBe('get_weather');
    expect(tool!.description).toBe('Get weather by city');
  });

  it('returns undefined for unknown tool', () => {
    expect(getTool('nonexistent')).toBeUndefined();
  });

  it('executes a registered tool', async () => {
    registerTool(weatherTool);
    const result = await executeTool('get_weather', { city: 'Beijing' });
    expect(JSON.parse(result)).toEqual({ city: 'Beijing', temp: 25 });
  });

  it('returns error JSON for unknown tool', async () => {
    const result = await executeTool('unknown_tool', {});
    expect(JSON.parse(result)).toHaveProperty('error');
  });

  it('returns error JSON when tool throws', async () => {
    registerTool(failingTool);
    const result = await executeTool('failing_tool', {});
    expect(JSON.parse(result)).toHaveProperty('error', 'Tool execution failed: Boom');
  });

  it('lists all registered tools', () => {
    registerTool(weatherTool);
    registerTool(failingTool);
    const all = getAllTools();
    expect(all.length).toBeGreaterThanOrEqual(2);
    expect(all.map((t) => t.name)).toContain('get_weather');
  });
});
