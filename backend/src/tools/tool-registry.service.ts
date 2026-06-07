import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { ChatTool } from '../llm/lmstudio.service';
import { ServerTool } from './tool.types';
import { weatherTool } from './weather.tool';
import { queryItemsTool } from './query-items.tool';
import { longTaskTool } from './long-task.tool';
import { deleteItemTool } from './delete-item.tool';
import { bookFlightTool, showChartTool } from './generative.tool';

@Injectable()
export class ToolRegistryService {
  private readonly tools = new Map<string, ServerTool>();

  constructor() {
    for (const tool of [
      weatherTool,
      queryItemsTool,
      longTaskTool,
      deleteItemTool,
      bookFlightTool,
      showChartTool,
    ] as ServerTool[]) {
      this.tools.set(tool.name, tool);
    }
  }

  get(name: string): ServerTool | undefined {
    return this.tools.get(name);
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  /** OpenAI tool definitions for every registered server tool. */
  toOpenAiTools(): ChatTool[] {
    return [...this.tools.values()].map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: z.toJSONSchema(tool.schema, { target: 'draft-7' }) as Record<
          string,
          unknown
        >,
      },
    }));
  }
}
