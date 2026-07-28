// ============================================================
// Tool Executor — Registration and execution of agent tools
// ============================================================

import type { ToolDefinition } from '../../shared/types';

const toolRegistry = new Map<string, ToolDefinition>();

/**
 * Registers a tool definition so it can be looked up and executed by name.
 *
 * @param tool - The {@link ToolDefinition} to register. Its `name` property is
 *   used as the registry key; an existing entry under the same name will be
 *   silently overwritten.
 */
export function registerTool(tool: ToolDefinition): void {
  toolRegistry.set(tool.name, tool);
}

/**
 * Retrieves a single tool definition by its registered name.
 *
 * @param name - The name of the tool to look up.
 * @returns The matching {@link ToolDefinition}, or `undefined` if no tool with
 *   that name has been registered.
 */
export function getTool(name: string): ToolDefinition | undefined {
  return toolRegistry.get(name);
}

/**
 * Returns a snapshot of every currently registered tool as a flat array.
 *
 * @returns An array of all {@link ToolDefinition} objects held in the
 *   registry. The order matches insertion order.
 */
export function getAllTools(): ToolDefinition[] {
  return Array.from(toolRegistry.values());
}

/**
 * Executes a registered tool with the supplied arguments and returns the
 * result as a JSON string. If the tool is not found the returned JSON encodes
 * an `error` property; the same error envelope is used when the tool's
 * {@link ToolDefinition.execute} promise rejects.
 *
 * **Note:** This function always resolves — caught errors are serialised into
 * the JSON result rather than being re-thrown.
 *
 * @param name - The registered name of the tool to execute.
 * @param args  - A key-value map of arguments passed to the tool's `execute`
 *   method.
 * @returns A JSON string. On success the string is whatever the tool's
 *   `execute` method returns; on failure it wraps the error message in
 *   `{ error: "..." }`.
 */
export async function executeTool(name: string, args: Record<string, unknown>): Promise<string> {
  const tool = toolRegistry.get(name);
  if (!tool) {
    return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
  try {
    return await tool.execute(args);
  } catch (err: any) {
    return JSON.stringify({ error: `Tool execution failed: ${err.message}` });
  }
}
