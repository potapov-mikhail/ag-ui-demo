import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';

/** Feature 9: human-in-the-loop. A dangerous tool pauses for approval. */
@Component({
  selector: 'app-hitl-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel],
  template: `
    <h2>Human-in-the-loop</h2>
    <p class="lead">Try: <i>“delete item sku-3”</i>. The run pauses until you approve, edit, or reject.</p>
    <div class="grid">
      <app-chat-panel [client]="client" placeholder="e.g. delete item sku-3" />
      <aside>
        @if (client.interrupt(); as it) {
          <div class="approval" role="dialog" aria-label="Approval required">
            <h3>⏸ Approval required</h3>
            <p>{{ it.message }}</p>
            <label>Arguments
              <textarea [value]="editArgs()" (input)="editArgs.set($any($event.target).value)" rows="4"></textarea>
            </label>
            <div class="actions">
              <button (click)="approve()">Approve</button>
              <button class="ghost" (click)="edit()">Approve with edits</button>
              <button class="danger" (click)="reject()">Reject</button>
            </div>
          </div>
        } @else {
          <p class="muted">No pending approvals.</p>
        }
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .approval { border: 1px solid var(--accent); border-radius: 10px; padding: 1rem; background: var(--surface); }
      textarea { width: 100%; font-family: monospace; margin-top: 0.3rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: inherit; padding: 0.4rem; }
      .actions { display: flex; gap: 0.5rem; margin-top: 0.6rem; flex-wrap: wrap; }
      .muted { opacity: 0.6; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class HitlPage {
  readonly client = new AgentClient();
  readonly editArgs = signal('{}');

  constructor() {
    // Seed the editable args box whenever a new interrupt arrives.
    effect(() => {
      const it = this.client.interrupt();
      if (it) this.editArgs.set(JSON.stringify(it.args ?? {}, null, 2));
    });
  }

  approve(): void {
    const it = this.client.interrupt();
    if (it) void this.client.resume({ interruptId: it.interruptId, decision: 'approve' });
  }

  edit(): void {
    const it = this.client.interrupt();
    if (!it) return;
    let parsed: unknown = {};
    try {
      parsed = JSON.parse(this.editArgs());
    } catch {
      parsed = it.args;
    }
    void this.client.resume({ interruptId: it.interruptId, decision: 'edit', editedArgs: parsed });
  }

  reject(): void {
    const it = this.client.interrupt();
    if (it) void this.client.resume({ interruptId: it.interruptId, decision: 'reject' });
  }
}
