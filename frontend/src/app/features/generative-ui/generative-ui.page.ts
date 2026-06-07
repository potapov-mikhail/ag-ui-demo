import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';
import { GenerativeView } from '../../shared/generative-view';

/** Feature 7: agent returns a typed object the frontend maps to a component. */
@Component({
  selector: 'app-generative-ui-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel, GenerativeView],
  template: `
    <h2>Generative UI</h2>
    <p class="lead">
      Try: <i>“weather in Berlin”</i>, <i>“book a flight from NYC to LA”</i>, or <i>“chart weekly sales”</i>.
      Each typed payload renders as a dedicated component.
    </p>
    <div class="grid">
      <app-chat-panel [client]="client" placeholder="Ask for a weather / flight / chart card" />
      <aside>
        <h3>Rendered cards</h3>
        <div class="cards">
          @for (ui of client.generativeUi(); track $index) {
            <app-generative-view [payload]="ui" />
          } @empty {
            <p class="muted">Cards appear here when the agent returns a typed object.</p>
          }
        </div>
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .cards { display: flex; flex-wrap: wrap; gap: 0.75rem; }
      .muted { opacity: 0.6; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class GenerativeUiPage {
  readonly client = new AgentClient();
}
