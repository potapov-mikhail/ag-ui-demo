import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';

/** Feature 3 (stretch): thinking steps from the model's reasoning stream. */
@Component({
  selector: 'app-thinking-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel],
  template: `
    <h2>Thinking steps</h2>
    <p class="lead">
      If the model emits reasoning, it streams here as a collapsible trace — separate from the answer.
      <span class="note">Model-dependent: only reasoning-capable models populate this.</span>
    </p>
    <div class="grid">
      <app-chat-panel [client]="client" placeholder="Ask something that needs a few steps…" />
      <aside>
        <details open>
          <summary>Reasoning trace</summary>
          @if (client.thinking()) {
            <pre class="thinking">{{ client.thinking() }}</pre>
          } @else {
            <p class="muted">No reasoning emitted yet.</p>
          }
        </details>
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .note { display: block; font-size: 0.8rem; opacity: 0.6; }
      .thinking { white-space: pre-wrap; background: var(--surface-2); padding: 0.6rem; border-radius: 8px; font-size: 0.8rem; max-height: 50vh; overflow-y: auto; }
      .muted { opacity: 0.6; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class ThinkingPage {
  readonly client = new AgentClient();
}
