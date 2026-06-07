import { Body, Controller, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { RunAgentInput } from '@ag-ui/core';
import { EventEncoder } from '@ag-ui/encoder';
import { AgentService } from './agent.service';

/**
 * AG-UI transport. We deliberately avoid Nest's @Sse() decorator (GET-only, no
 * request body) and stream SSE manually over a POST that carries RunAgentInput.
 */
@Controller()
export class AgentController {
  constructor(private readonly agent: AgentService) {}

  @Post('agent')
  run(@Body() input: RunAgentInput, @Req() req: Request, @Res() res: Response): void {
    const encoder = new EventEncoder();

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // disable proxy buffering
    res.flushHeaders?.();

    const subscription = this.agent.run(input).subscribe({
      next: (event) => res.write(encoder.encodeSSE(event)),
      error: () => res.end(),
      complete: () => res.end(),
    });

    // Client disconnect -> cancel the run.
    req.on('close', () => subscription.unsubscribe());
  }
}
