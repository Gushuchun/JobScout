// ============================================================
// Test Setup — Chrome API Mocks + DOM Environment
// ============================================================

import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';
import { vi } from 'vitest';

// ---- Chrome Extensions API Mock ----

const chromeStorage: Record<string, any> = {};

(globalThis as any).chrome = {
  storage: {
    local: {
      get: vi.fn((keys?: string | string[] | Record<string, any>) => {
        if (typeof keys === 'string') return Promise.resolve({ [keys]: chromeStorage[keys] });
        if (Array.isArray(keys)) {
          const result: Record<string, any> = {};
          keys.forEach((k) => {
            if (chromeStorage[k] !== undefined) result[k] = chromeStorage[k];
          });
          return Promise.resolve(result);
        }
        return Promise.resolve({ ...chromeStorage });
      }),
      set: vi.fn((items: Record<string, any>) => {
        Object.assign(chromeStorage, items);
        return Promise.resolve();
      }),
      remove: vi.fn((keys: string | string[]) => {
        const keyList = Array.isArray(keys) ? keys : [keys];
        keyList.forEach((k) => delete chromeStorage[k]);
        return Promise.resolve();
      }),
      clear: vi.fn(() => {
        Object.keys(chromeStorage).forEach((k) => delete chromeStorage[k]);
        return Promise.resolve();
      }),
    },
  },
  runtime: {
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onConnect: {
      addListener: vi.fn(),
    },
    sendMessage: vi.fn((_msg: any) => Promise.resolve()),
    connect: vi.fn(() => ({
      postMessage: vi.fn(),
      onMessage: {
        addListener: vi.fn(),
      },
      disconnect: vi.fn(),
    })),
    lastError: undefined,
  },
  tabs: {
    query: vi.fn(() => Promise.resolve([{ id: 1, url: 'https://www.zhipin.com/web/geek/job' }])),
    sendMessage: vi.fn((_tabId: number, _msg: any) => Promise.resolve({ jobs: [] })),
    create: vi.fn(() => Promise.resolve({ id: 2 })),
  },
  sidePanel: {
    setPanelBehavior: vi.fn(() => Promise.resolve()),
  },
};

// ---- Fetch Mock Helper ----

export function mockFetch(response: any, status = 200) {
  (globalThis as any).fetch = vi.fn(() =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(response),
      text: () => Promise.resolve(JSON.stringify(response)),
      body: null,
    }),
  );
}

export function mockFetchStream(chunks: string[]) {
  let index = 0;
  const encoder = new TextEncoder();

  (globalThis as any).fetch = vi.fn(() => {
    const stream = new ReadableStream({
      pull(controller: ReadableStreamDefaultController) {
        if (index < chunks.length) {
          controller.enqueue(encoder.encode(chunks[index]));
          index++;
        } else {
          controller.close();
        }
      },
    });

    return Promise.resolve({
      ok: true,
      status: 200,
      body: stream,
      text: () => Promise.resolve(chunks.join('')),
    });
  });
}

// Helper: wait for async operations
export function flush() {
  return new Promise((r) => setTimeout(r, 10));
}
