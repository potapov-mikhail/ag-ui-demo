import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { AgentClient } from '../../core/agent-client';

/** Feature 10: agent steering — send a new instruction mid-run to redirect the agent. */
@Component({
  selector: 'app-steering-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Agent steering</h2>
    <p class="lead">
      Ask for something long (<i>“write a 200-word story about a robot”</i>), then while it streams
      send a redirect (<i>“actually, make it about a cat”</i>). The current run is cancelled and a new
      one starts with your new instruction.
    </p>

    <div class="transcript">
      @for (msg of client.messages(); track msg.id) {
        <div class="bubble" [attr.data-role]="msg.role">
          <span class="role">{{ msg.role }}</span>
          <span class="content">{{ msg.content }}</span>
        </div>
      } @empty {
        <p class="muted">No messages yet.</p>
      }
      @if (client.status() === 'running') {
        <p class="status">● streaming… (send again to steer)</p>
      }
    </div>

    <form class="composer" (submit)="send($event)">
      <input
        [value]="draft()"
        (input)="draft.set($any($event.target).value)"
        placeholder="Send anytime — even mid-run"
        aria-label="Message"
      />
      <button type="submit" [disabled]="!draft().trim()">
        {{ client.status() === 'running' ? 'Steer' : 'Send' }}
      </button>
    </form>
  `,
  styles: [
    `
      .transcript { display: flex; flex-direction: column; gap: 0.5rem; min-height: 200px; max-height: 55vh; overflow-y: auto; padding: 0.5rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); margin-bottom: 0.75rem; }
      .bubble { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.5rem 0.65rem; border-radius: 8px; max-width: 85%; }
      .bubble[data-role='user'] { align-self: flex-end; background: var(--accent-soft); }
      .bubble[data-role='assistant'] { align-self: flex-start; background: var(--surface-2); }
      .role { font-size: 0.7rem; text-transform: uppercase; opacity: 0.6; }
      .content { white-space: pre-wrap; }
      .status { color: var(--accent); font-size: 0.85rem; }
      .composer { display: flex; gap: 0.5rem; }
      .composer input { flex: 1; padding: 0.55rem 0.7rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: inherit; }
      .muted { opacity: 0.6; }
    `,
  ],
})
export class SteeringPage {
  readonly client = new AgentClient();
  readonly draft = signal('');

  async send(event: Event): Promise<void> {
    event.preventDefault();
    const text = this.draft().trim();
    if (!text) return;
    this.draft.set('');
    if (this.client.status() === 'running') {
      this.client.cancel();
      // Give the cancelled run a tick to unwind before starting a new one.
      await new Promise((r) => setTimeout(r, 50));
    }
    void this.client.send(text);
  }
}
