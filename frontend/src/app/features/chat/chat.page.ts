import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';

/** Feature 1: streaming chat with cancel & continue. */
@Component({
  selector: 'app-chat-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel],
  template: `
    <h2>Streaming chat</h2>
    <p class="lead">Tokens stream in live. Use <b>Cancel</b> to stop mid-generation and <b>Continue</b> to resume.</p>
    <app-chat-panel [client]="client" [showContinue]="true" />
  `,
})
export class ChatPage {
  readonly client = new AgentClient();
}
