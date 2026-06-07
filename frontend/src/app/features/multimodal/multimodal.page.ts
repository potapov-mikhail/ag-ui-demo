import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { AgentClient } from '../../core/agent-client';

/** Feature 11 (stretch): multimodality — upload an image and ask about it. */
@Component({
  selector: 'app-multimodal-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Multimodality</h2>
    <p class="lead">
      Upload an image and ask about it. <span class="note">Works only with a vision model
      (e.g. gemma-4-e4b-it). With a text-only model you'll get a graceful answer that it can't see images.</span>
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
    </div>

    @if (preview()) {
      <img class="preview" [src]="preview()!" alt="upload preview" />
    }
    @if (client.error(); as err) { <p class="error">⚠ {{ err }}</p> }

    <form class="composer" (submit)="send($event)">
      <input type="file" accept="image/*" (change)="onFile($event)" aria-label="Image" />
      <input [value]="draft()" (input)="draft.set($any($event.target).value)" placeholder="Ask about the image…" aria-label="Prompt" />
      <button type="submit" [disabled]="client.status() === 'running' || !preview()">Send</button>
    </form>
  `,
  styles: [
    `
      .transcript { display: flex; flex-direction: column; gap: 0.5rem; min-height: 160px; max-height: 45vh; overflow-y: auto; padding: 0.5rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); margin-bottom: 0.5rem; }
      .bubble { padding: 0.5rem 0.65rem; border-radius: 8px; max-width: 85%; display: flex; flex-direction: column; }
      .bubble[data-role='user'] { align-self: flex-end; background: var(--accent-soft); }
      .bubble[data-role='assistant'] { align-self: flex-start; background: var(--surface-2); }
      .role { font-size: 0.7rem; text-transform: uppercase; opacity: 0.6; }
      .content { white-space: pre-wrap; }
      .preview { max-width: 220px; border-radius: 8px; border: 1px solid var(--border); margin-bottom: 0.5rem; }
      .composer { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
      .composer input[type='text'], .composer input:not([type]) { flex: 1; padding: 0.55rem 0.7rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: inherit; }
      .note { display: block; font-size: 0.8rem; opacity: 0.6; }
      .error { color: var(--danger); }
      .muted { opacity: 0.6; }
    `,
  ],
})
export class MultimodalPage {
  readonly client = new AgentClient();
  readonly draft = signal('');
  readonly preview = signal<string | null>(null);

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => this.preview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  send(event: Event): void {
    event.preventDefault();
    const dataUrl = this.preview();
    if (!dataUrl || this.client.status() === 'running') return;
    const text = this.draft().trim() || 'What is in this image?';
    this.draft.set('');
    void this.client.sendImage(text, dataUrl);
  }
}
