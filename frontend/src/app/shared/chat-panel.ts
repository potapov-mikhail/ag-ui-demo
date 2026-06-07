import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { AgentClient, RunOptions } from '../core/agent-client';

/** Reusable chat surface: transcript + composer + cancel/continue. */
@Component({
  selector: 'app-chat-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chat">
      <div class="transcript">
        @for (msg of client().messages(); track msg.id) {
          <div class="bubble" [attr.data-role]="msg.role">
            <span class="role">{{ msg.role }}</span>
            <span class="content">{{ msg.content }}</span>
          </div>
        } @empty {
          <p class="muted">No messages yet. Say something below.</p>
        }
        @if (client().status() === 'running') {
          <div class="bubble" data-role="assistant">
            <span class="role">assistant</span>
            <span class="content typing">▋</span>
          </div>
        }
      </div>

      @if (client().error(); as err) {
        <p class="error" role="alert">⚠ {{ err }}</p>
      }

      <form class="composer" (submit)="onSubmit($event)">
        <input
          type="text"
          [value]="draft()"
          (input)="draft.set($any($event.target).value)"
          [placeholder]="placeholder()"
          [disabled]="client().status() === 'running'"
          aria-label="Message"
        />
        @if (client().status() === 'running') {
          <button type="button" class="danger" (click)="client().cancel()">Cancel</button>
        } @else {
          <button type="submit" [disabled]="!draft().trim()">Send</button>
        }
        @if (showContinue() && client().status() !== 'running' && client().messages().length) {
          <button type="button" class="ghost" (click)="client().continue(runOptions())">Continue</button>
        }
      </form>
    </div>
  `,
  styles: [
    `
      .chat { display: flex; flex-direction: column; gap: 0.75rem; }
      .transcript {
        display: flex; flex-direction: column; gap: 0.5rem;
        min-height: 160px; max-height: 50vh; overflow-y: auto;
        padding: 0.5rem; border: 1px solid var(--border); border-radius: 8px;
        background: var(--surface);
      }
      .bubble { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.5rem 0.65rem; border-radius: 8px; max-width: 85%; }
      .bubble[data-role='user'] { align-self: flex-end; background: var(--accent-soft); }
      .bubble[data-role='assistant'] { align-self: flex-start; background: var(--surface-2); }
      .bubble[data-role='tool'] { align-self: flex-start; background: transparent; border: 1px dashed var(--border); font-family: monospace; font-size: 0.8rem; }
      .role { font-size: 0.7rem; text-transform: uppercase; opacity: 0.6; }
      .content { white-space: pre-wrap; }
      .typing { opacity: 0.5; }
      .composer { display: flex; gap: 0.5rem; }
      .composer input { flex: 1; padding: 0.55rem 0.7rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: inherit; }
      .error { color: var(--danger); margin: 0; }
      .muted { opacity: 0.6; }
    `,
  ],
})
export class ChatPanel {
  readonly client = input.required<AgentClient>();
  readonly runOptions = input<RunOptions>({});
  readonly placeholder = input('Type a message…');
  readonly showContinue = input(false);

  readonly draft = signal('');

  onSubmit(event: Event): void {
    event.preventDefault();
    const text = this.draft().trim();
    if (!text || this.client().status() === 'running') return;
    this.draft.set('');
    void this.client().send(text, this.runOptions());
  }
}
