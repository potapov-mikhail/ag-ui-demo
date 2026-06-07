import { BaseEvent } from '@ag-ui/core';
import { z } from 'zod';

export interface ToolContext {
  toolCallId: string;
  /** Emit AG-UI events while the tool runs (e.g. streamed progress logs). */
  emit: (event: BaseEvent) => void;
  signal?: AbortSignal;
}

export interface ServerTool<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: S;
  /** Dangerous tools are paused for human approval before execution. (feature 9) */
  dangerous?: boolean;
  execute(args: z.infer<S>, ctx: ToolContext): Promise<string>;
}
