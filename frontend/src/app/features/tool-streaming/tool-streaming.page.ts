import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';

/** Feature 6: a long-running tool that streams progress logs in real time. */
@Component({
  selector: 'app-tool-streaming-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel],
  template: `
    <h2>Tool output streaming</h2>
    <p class="lead">Try: <i>“run a long task with 5 steps”</i>. Progress logs stream as the tool runs.</p>
    <div class="grid">
      <app-chat-panel [client]="client" placeholder="e.g. run a long background task" />
      <aside>
        <h3>Live tool logs</h3>
        <div class="logs">
          @for (log of client.toolLogs(); track $index) {
            <div class="log">
              @if (log.progress != null) { <span class="pct">{{ log.progress }}%</span> }
              <span>{{ log.line }}</span>
            </div>
          } @empty {
            <p class="muted">No logs yet.</p>
          }
        </div>
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .logs { display: flex; flex-direction: column; gap: 0.3rem; font-family: monospace; font-size: 0.82rem; max-height: 50vh; overflow-y: auto; }
      .log { display: flex; gap: 0.5rem; padding: 0.3rem 0.5rem; background: var(--surface-2); border-radius: 6px; }
      .pct { color: var(--accent); font-weight: 700; min-width: 3rem; }
      .muted { opacity: 0.6; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class ToolStreamingPage {
  readonly client = new AgentClient();
}
