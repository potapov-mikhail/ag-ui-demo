import { Injectable } from '@nestjs/common';
import { ChatMessage } from '../llm/lmstudio.service';

export interface PendingInterrupt {
  interruptId: string;
  threadId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
  /** OpenAI message history up to and including the assistant tool-call request. */
  messages: ChatMessage[];
  createdAt: number;
}

/**
 * In-memory store of runs paused awaiting human approval. Keyed by interruptId.
 * (feature 9 — human-in-the-loop). For a demo this is process-local and unbounded;
 * a real system would persist and expire these.
 */
@Injectable()
export class InterruptService {
  private readonly pending = new Map<string, PendingInterrupt>();

  save(interrupt: PendingInterrupt): void {
    this.pending.set(interrupt.interruptId, interrupt);
  }

  take(interruptId: string): PendingInterrupt | undefined {
    const found = this.pending.get(interruptId);
    if (found) this.pending.delete(interruptId);
    return found;
  }
}
