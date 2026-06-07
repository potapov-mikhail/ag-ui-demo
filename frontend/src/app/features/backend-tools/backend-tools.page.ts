import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';
import { ToolCallsView } from '../../shared/tool-calls-view';

/** Feature 5: server tools whose typed results render as cards/tables. */
@Component({
  selector: 'app-backend-tools-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel, ToolCallsView],
  template: `
    <h2>Backend tool rendering</h2>
    <p class="lead">
      Try: <i>“what's the weather in Tokyo?”</i> or <i>“show me peripherals in the catalog”</i>.
      The server runs the tool and the typed result renders below.
    </p>
    <div class="grid">
      <app-chat-panel [client]="client" placeholder="Ask about weather or the catalog" />
      <aside>
        <h3>Tool calls & results</h3>
        <app-tool-calls-view [calls]="client.toolCalls()" />
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class BackendToolsPage {
  readonly client = new AgentClient();
}
