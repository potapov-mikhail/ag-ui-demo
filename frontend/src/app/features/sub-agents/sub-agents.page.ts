import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AgentClient, RunOptions } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';

/** Feature 12 (stretch): one agent delegates to a planner then a worker sub-agent. */
@Component({
  selector: 'app-sub-agents-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel],
  template: `
    <h2>Sub-agents</h2>
    <p class="lead">
      The request is handled in two passes — a <b>planner</b> drafts steps, a <b>worker</b> executes them.
      The delegation trace streams on the right.
    </p>
    <div class="grid">
      <app-chat-panel [client]="client" [runOptions]="runOptions" placeholder="Ask a multi-step question" />
      <aside>
        <h3>Delegation trace</h3>
        <div class="trace">
          @for (t of client.subAgentTrace(); track $index) {
            <div class="step" [attr.data-phase]="t.phase">
              <b>{{ t.agent }}</b> · {{ t.phase }}
              <div class="detail">{{ t.detail }}</div>
            </div>
          } @empty {
            <p class="muted">Trace appears once you ask something.</p>
          }
        </div>
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .trace { display: flex; flex-direction: column; gap: 0.4rem; }
      .step { border-left: 3px solid var(--accent); padding: 0.3rem 0.6rem; background: var(--surface); border-radius: 0 8px 8px 0; }
      .step[data-phase='finish'] { border-left-color: var(--ok); }
      .detail { font-size: 0.82rem; opacity: 0.75; }
      .muted { opacity: 0.6; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class SubAgentsPage {
  readonly client = new AgentClient();
  readonly runOptions: RunOptions = { forwardedProps: { subAgents: true } };
}
