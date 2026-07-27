// ============================================================
// Tool: search_market_value — Search skill market salary data via Tavily
// ============================================================

import type { ToolDefinition } from '../../shared/types';
import { registerTool } from '../agent-engine/tool-executor';

let tavilyApiKey: string | null = null;

export function setTavilyApiKey(key: string) {
  tavilyApiKey = key;
}

export const marketValueTool: ToolDefinition = {
  name: 'search_market_value',
  description: 'Search market salary data and demand trends for specific technical skills in a city',
  parameters: {
    type: 'object',
    properties: {
      skills: {
        type: 'string',
        description: 'Comma-separated list of skills to search, e.g., "Python, Go, AWS"',
      },
      city: {
        type: 'string',
        description: 'City name, defaults to "深圳"',
      },
    },
    required: ['skills'],
  },
  execute: async (args: Record<string, unknown>) => {
    const skills = args.skills as string;
    const city = (args.city as string) || '深圳';
    if (!skills) return JSON.stringify({ error: 'skills is required' });

    const key = tavilyApiKey || await getStoredTavilyKey();
    if (!key) {
      return JSON.stringify({ error: 'TAVILY_API_KEY not configured' });
    }

    try {
      const resp = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${skills} ${city} salary market data developer`,
          max_results: 5,
          search_depth: 'basic',
        }),
      });

      if (!resp.ok) {
        return JSON.stringify({ error: `Tavily search failed: ${resp.status}` });
      }

      const data = await resp.json();
      const results = (data.results || []).map((r: any) => ({
        title: r.title,
        content: r.content,
        url: r.url,
      }));

      return JSON.stringify(results, null, 2);
    } catch (err: any) {
      return JSON.stringify({ error: `Search failed: ${err.message}` });
    }
  },
};

async function getStoredTavilyKey(): Promise<string | null> {
  const result = await chrome.storage.local.get('tavily_api_key');
  return result.tavily_api_key || null;
}

// Register on import
registerTool(marketValueTool);
