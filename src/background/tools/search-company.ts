// ============================================================
// Tool: search_company — Search company info via Tavily API
// ============================================================

import type { ToolDefinition } from '../../shared/types';
import { registerTool } from '../agent-engine/tool-executor';

let tavilyApiKey: string | null = null;

export function setTavilyApiKey(key: string) {
  tavilyApiKey = key;
}

export const searchCompanyTool: ToolDefinition = {
  name: 'search_company',
  description: 'Search the internet for company information: reviews, funding, layoffs, size, culture, and interview experiences',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Company name to search for, optionally with keywords like "review", "layoff", "funding"',
      },
    },
    required: ['query'],
  },
  execute: async (args: Record<string, unknown>) => {
    const query = args.query as string;
    if (!query) return JSON.stringify({ error: 'query is required' });

    const key = tavilyApiKey || await getStoredTavilyKey();
    if (!key) {
      return JSON.stringify({ error: 'TAVILY_API_KEY not configured. Please set it in Settings.' });
    }

    try {
      const resp = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${query} company review funding culture`,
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
registerTool(searchCompanyTool);
