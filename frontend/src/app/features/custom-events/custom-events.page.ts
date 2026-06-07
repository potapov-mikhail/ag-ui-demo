import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';

/** Feature 2: custom events (per-run metrics & raw custom-event trace). */
@Component({
  selector: 'app-custom-events-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel, JsonPipe],
  template: `
    <h2>Custom events</h2>
    <p class="lead">The backend emits typed <code>CUSTOM</code> events (metrics, traces). They render here as their own UI.</p>
    <div class="grid">
      <app-chat-panel [client]="client" placeholder="Ask anything — watch the metrics chip" />
      <aside>
        @if (client.metrics(); as m) {
          <div class="chip-row">
            <span class="chip">model: {{ m.model }}</span>
            <span class="chip">{{ m.elapsedMs }} ms</span>
            @if (m.totalTokens) { <span class="chip">{{ m.totalTokens }} tok</span> }
          </div>
        } @else {
          <p class="muted">Metrics appear after the first run.</p>
        }
        <h3>Custom event trace</h3>
        <div class="trace">
          @for (e of client.customEvents(); track $index) {
            <div class="ev"><b>{{ e.name }}</b><pre>{{ e.value | json }}</pre></div>
          } @empty {
            <p class="muted">No custom events yet.</p>
          }
        </div>
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .chip-row { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 1rem; }
      .chip { padding: 0.25rem 0.6rem; border-radius: 999px; background: var(--accent-soft); font-size: 0.8rem; }
      .trace { display: flex; flex-direction: column; gap: 0.5rem; max-height: 50vh; overflow-y: auto; }
      .ev pre { margin: 0.2rem 0 0; font-size: 0.75rem; background: var(--surface-2); padding: 0.4rem; border-radius: 6px; white-space: pre-wrap; }
      .muted { opacity: 0.6; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class CustomEventsPage {
  readonly client = new AgentClient();
}
