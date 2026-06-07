import { z } from 'zod';
import { ServerTool } from './tool.types';
import { custom } from '../shared/events';
import { CustomEventName, ToolLogPayload } from '../shared/types';

const schema = z.object({
  label: z.string().optional().describe('What the task is doing, for the log header.'),
  steps: z.number().int().min(2).max(10).optional(),
});

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Simulates a long-running job that streams progress logs in real time. (feature 6) */
export const longTaskTool: ServerTool<typeof schema> = {
  name: 'runLongTask',
  description:
    'Run a long background task (~5s) that streams incremental progress logs. Use when asked to process, build, or analyze something that takes time.',
  schema,
  async execute({ label, steps }, ctx) {
    const total = steps ?? 5;
    const title = label ?? 'Background task';
    for (let i = 1; i <= total; i++) {
      if (ctx.signal?.aborted) break;
      await sleep(1000);
      const payload: ToolLogPayload = {
        toolCallId: ctx.toolCallId,
        toolName: 'runLongTask',
        line: `${title}: step ${i}/${total} complete`,
        progress: Math.round((i / total) * 100),
      };
      ctx.emit(custom(CustomEventName.ToolLog, payload));
    }
    return JSON.stringify({ status: 'completed', title, steps: total });
  },
};
