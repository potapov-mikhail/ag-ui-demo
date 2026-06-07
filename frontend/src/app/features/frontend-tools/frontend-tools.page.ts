import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AgentClient, RunOptions } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';
import { ToolCallsView } from '../../shared/tool-calls-view';
import { ThemeService } from '../../core/theme.service';
import { ClientTool } from '../../core/ag-ui.types';

/** Feature 4: client-declared tools the browser executes, returning results to the agent. */
@Component({
  selector: 'app-frontend-tools-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel, ToolCallsView],
  template: `
    <h2>Frontend tool calls</h2>
    <p class="lead">
      Try: <i>“switch to dark theme”</i> or <i>“take me to the shared state page”</i>.
      The agent calls a tool, the browser runs it, and the result goes back to the agent.
    </p>
    <p class="muted">Available themes: {{ theme.available.join(', ') }}. Current: <b>{{ theme.theme() }}</b></p>
    <div class="grid">
      <app-chat-panel [client]="client" [runOptions]="runOptions" placeholder="e.g. switch to ocean theme" />
      <aside>
        <h3>Tool calls</h3>
        <app-tool-calls-view [calls]="client.toolCalls()" />
      </aside>
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .muted { opacity: 0.7; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class FrontendToolsPage {
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  readonly client = new AgentClient();

  private readonly tools: ClientTool[] = [
    {
      name: 'changeTheme',
      description: 'Change the app color theme. One of: light, dark, solar, ocean.',
      parameters: {
        type: 'object',
        properties: { color: { type: 'string', description: 'theme name' } },
        required: ['color'],
      },
      execute: (args: { color?: string }) => {
        const applied = this.theme.set(args?.color ?? 'light');
        return JSON.stringify({ ok: true, theme: applied });
      },
    },
    {
      name: 'navigateTo',
      description: 'Navigate to an app route, e.g. /shared-state, /generative-ui, /chat.',
      parameters: {
        type: 'object',
        properties: { route: { type: 'string', description: 'route path' } },
        required: ['route'],
      },
      execute: async (args: { route?: string }) => {
        const route = (args?.route ?? '/').startsWith('/') ? args!.route! : `/${args?.route}`;
        const ok = await this.router.navigateByUrl(route);
        return JSON.stringify({ navigated: ok, route });
      },
    },
  ];

  readonly runOptions: RunOptions = { tools: this.tools };
}
