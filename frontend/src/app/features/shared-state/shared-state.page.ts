import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { AgentClient } from '../../core/agent-client';
import { ChatPanel } from '../../shared/chat-panel';
import { SharedTask } from '../../core/ag-ui.types';

/** Feature 8: shared state — a task list edited by both the user and the agent. */
@Component({
  selector: 'app-shared-state-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatPanel],
  template: `
    <h2>Shared state</h2>
    <p class="lead">
      The task list is shared between you and the agent. Edit it directly, or ask the agent
      <i>“add a task to buy milk”</i> / <i>“mark the first task done”</i>. The agent sends
      <code>STATE_SNAPSHOT</code>/<code>STATE_DELTA</code>; your edits are sent back on the next run.
    </p>
    <div class="grid">
      <section>
        <h3>Tasks ({{ tasks().length }})</h3>
        <form class="add" (submit)="addTask($event)">
          <input [value]="draft()" (input)="draft.set($any($event.target).value)" placeholder="New task…" aria-label="New task" />
          <button type="submit" [disabled]="!draft().trim()">Add</button>
        </form>
        <ul class="list">
          @for (task of tasks(); track task.id) {
            <li>
              <label>
                <input type="checkbox" [checked]="task.done" (change)="toggle(task)" />
                <span [class.done]="task.done">{{ task.title }}</span>
              </label>
              <button class="ghost" (click)="remove(task)" aria-label="Remove">✕</button>
            </li>
          } @empty {
            <li class="muted">No tasks yet.</li>
          }
        </ul>
      </section>
      <app-chat-panel [client]="client" placeholder="Ask the agent to edit the list" />
    </div>
  `,
  styles: [
    `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      .add { display: flex; gap: 0.5rem; margin-bottom: 0.75rem; }
      .add input { flex: 1; padding: 0.5rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: inherit; }
      .list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.35rem; }
      .list li { display: flex; justify-content: space-between; align-items: center; padding: 0.4rem 0.6rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); }
      label { display: flex; gap: 0.5rem; align-items: center; }
      .done { text-decoration: line-through; opacity: 0.6; }
      .muted { opacity: 0.6; border: none !important; }
      @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class SharedStatePage {
  readonly client = new AgentClient();
  readonly draft = signal('');

  readonly tasks = () => this.client.sharedState().tasks;

  addTask(event: Event): void {
    event.preventDefault();
    const title = this.draft().trim();
    if (!title) return;
    const next: SharedTask = { id: `local-${Date.now()}`, title, done: false };
    this.client.setSharedState({ tasks: [...this.tasks(), next] });
    this.draft.set('');
  }

  toggle(task: SharedTask): void {
    this.client.setSharedState({
      tasks: this.tasks().map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
    });
  }

  remove(task: SharedTask): void {
    this.client.setSharedState({ tasks: this.tasks().filter((t) => t.id !== task.id) });
  }
}
