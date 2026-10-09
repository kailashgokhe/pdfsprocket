import { AppError } from './errors.js';
import type { ToolHandler } from './types.js';

export class ToolRegistry {
  readonly #tools = new Map<string, ToolHandler>();

  register(handler: ToolHandler): this {
    const { id } = handler.descriptor;
    if (this.#tools.has(id)) {
      throw new Error(`Tool already registered: ${id}`);
    }
    this.#tools.set(id, handler);
    return this;
  }

  get(id: string): ToolHandler {
    const handler = this.#tools.get(id);
    if (!handler) {
      throw new AppError('TOOL_NOT_FOUND', `Unknown tool: ${id}`);
    }
    return handler;
  }

  has(id: string): boolean {
    return this.#tools.has(id);
  }

  list(): ToolHandler[] {
    return [...this.#tools.values()];
  }
}
