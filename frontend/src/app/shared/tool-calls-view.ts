import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ToolCallView } from '../core/ag-ui.types';

/** Lists tool calls observed during a run, with streamed args and results. */
@Component({
  selector: 'app-tool-calls-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (calls().length) {
      <div class="tool-calls">
        @for (call of calls(); track call.id) {
          <div class="tc" [attr.data-status]="call.status">
            <div class="head">
              <b>{{ call.name }}</b>
              <span class="badge">{{ call.status }}</span>
            </div>
            @if (call.args) {
              <pre class="args">{{ call.args }}</pre>
            }
            @if (call.result) {
              <pre class="result">{{ call.result }}</pre>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      .tool-calls { display: flex; flex-direction: column; gap: 0.5rem; }
      .tc { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.65rem; background: var(--surface); }
      .head { display: flex; justify-content: space-between; align-items: center; }
      .badge { font-size: 0.7rem; text-transform: uppercase; padding: 0.1rem 0.4rem; border-radius: 999px; background: var(--surface-2); }
      .tc[data-status='running'] .badge { background: var(--accent-soft); }
      pre { margin: 0.4rem 0 0; padding: 0.4rem; background: var(--surface-2); border-radius: 6px; font-size: 0.78rem; overflow-x: auto; white-space: pre-wrap; }
    `,
  ],
})
export class ToolCallsView {
  readonly calls = input.required<ToolCallView[]>();
}
