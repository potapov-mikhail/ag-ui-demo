import { signal } from '@angular/core';
import { HttpAgent } from '@ag-ui/client';
import type { AgentSubscriber } from '@ag-ui/client';
import { AGENT_URL } from './config';
import {
  ClientTool,
  GenerativeUiPayload,
  InterruptPayload,
  MetricsPayload,
  ResumeDecision,
  SharedState,
  SubAgentTracePayload,
  ToolCallView,
  ToolLogPayload,
  UiMessage,
} from './ag-ui.types';

let seq = 0;
const newId = () => `c-${Date.now()}-${seq++}`;

export interface RunOptions {
  /** Client-side tools the agent may call; executed in the browser. (feature 4) */
  tools?: ClientTool[];
  /** Extra orchestration flags sent to the backend (subAgents, etc.). */
  forwardedProps?: Record<string, unknown>;
}

/**
 * Wraps a single AG-UI HttpAgent and projects its event stream into Angular
 * signals. Instantiate one per feature page. Not a DI singleton on purpose so
 * each page has isolated conversation state.
 */
export class AgentClient {
  private readonly agent: HttpAgent;

  readonly messages = signal<UiMessage[]>([]);
  readonly status = signal<'idle' | 'running' | 'error'>('idle');
  readonly error = signal<string | null>(null);
  readonly toolCalls = signal<ToolCallView[]>([]);
  readonly toolLogs = signal<ToolLogPayload[]>([]);
  readonly metrics = signal<MetricsPayload | null>(null);
  readonly customEvents = signal<{ name: string; value: unknown; ts: number }[]>([]);
  readonly thinking = signal<string>('');
  readonly generativeUi = signal<GenerativeUiPayload[]>([]);
  readonly sharedState = signal<SharedState>({ tasks: [] });
  readonly interrupt = signal<InterruptPayload | null>(null);
  readonly subAgentTrace = signal<SubAgentTracePayload[]>([]);

  private clientToolNames = new Set<string>();
  private executors = new Map<string, ClientTool['execute']>();
  private pendingClientCalls: { id: string; name: string; args: string }[] = [];

  constructor() {
    this.agent = new HttpAgent({
      url: AGENT_URL,
      threadId: newId(),
      // Bind fetch to the window; the SDK calls it detached, which browsers reject.
      fetch: (input, init) => window.fetch(input, init),
    });
  }

  private subscriber: AgentSubscriber = {
    onTextMessageStartEvent: ({ event }) => {
      this.messages.update((m) => [
        ...m,
        { id: event.messageId, role: 'assistant', content: '' },
      ]);
    },
    onTextMessageContentEvent: ({ event }) => {
      this.messages.update((m) =>
        m.map((msg) =>
          msg.id === event.messageId ? { ...msg, content: msg.content + event.delta } : msg,
        ),
      );
    },
    onReasoningMessageContentEvent: ({ event }) => {
      this.thinking.update((t) => t + (event as { delta: string }).delta);
    },
    onToolCallStartEvent: ({ event }) => {
      const view: ToolCallView = {
        id: event.toolCallId,
        name: event.toolCallName,
        args: '',
        status: 'running',
      };
      this.toolCalls.update((c) => [...c, view]);
    },
    onToolCallArgsEvent: ({ event }) => {
      this.toolCalls.update((c) =>
        c.map((tc) => (tc.id === event.toolCallId ? { ...tc, args: tc.args + event.delta } : tc)),
      );
    },
    onToolCallEndEvent: ({ event }) => {
      const tc = this.toolCalls().find((t) => t.id === event.toolCallId);
      if (tc && this.clientToolNames.has(tc.name)) {
        this.pendingClientCalls.push({ id: tc.id, name: tc.name, args: tc.args });
      }
    },
    onToolCallResultEvent: ({ event }) => {
      this.toolCalls.update((c) =>
        c.map((tc) =>
          tc.id === event.toolCallId ? { ...tc, result: event.content, status: 'done' } : tc,
        ),
      );
    },
    onStateSnapshotEvent: ({ event }) => {
      this.sharedState.set((event.snapshot as SharedState) ?? { tasks: [] });
    },
    onStateChanged: ({ state }) => {
      if (state) this.sharedState.set(state as SharedState);
    },
    onCustomEvent: ({ event }) => {
      const name = event.name;
      const value = event.value;
      this.customEvents.update((e) => [...e, { name, value, ts: Date.now() }]);
      switch (name) {
        case 'metrics':
          this.metrics.set(value as MetricsPayload);
          break;
        case 'tool_log':
          this.toolLogs.update((l) => [...l, value as ToolLogPayload]);
          break;
        case 'interrupt':
          this.interrupt.set(value as InterruptPayload);
          break;
        case 'generative_ui':
          this.generativeUi.update((g) => [...g, value as GenerativeUiPayload]);
          break;
        case 'subagent_trace':
          this.subAgentTrace.update((t) => [...t, value as SubAgentTracePayload]);
          break;
      }
    },
    onRunErrorEvent: ({ event }) => {
      this.error.set((event as { message: string }).message);
    },
  };

  /** Send a user message and run the agent (with optional client tools). */
  async send(text: string, options: RunOptions = {}): Promise<void> {
    const userMsg = { id: newId(), role: 'user' as const, content: text };
    this.messages.update((m) => [...m, userMsg]);
    this.agent.addMessage({ id: userMsg.id, role: 'user', content: text });
    await this.runLoop(options);
  }

  /** Send a message with an attached image (data URL). (feature 11 — multimodality) */
  async sendImage(text: string, dataUrl: string, options: RunOptions = {}): Promise<void> {
    const match = /^data:(.+?);base64,(.*)$/.exec(dataUrl);
    const mimeType = match?.[1] ?? 'image/png';
    const value = match?.[2] ?? '';
    const content = [
      ...(text ? [{ type: 'text', text }] : []),
      { type: 'image', source: { type: 'data', mimeType, value } },
    ];
    const id = newId();
    this.messages.update((m) => [...m, { id, role: 'user', content: `🖼 ${text}`.trim() }]);
    this.agent.addMessage({ id, role: 'user', content } as never);
    await this.runLoop(options);
  }

  /** Resume a run paused for human approval. (feature 9) */
  async resume(decision: ResumeDecision, options: RunOptions = {}): Promise<void> {
    this.interrupt.set(null);
    await this.runLoop({ ...options, forwardedProps: { ...options.forwardedProps, resume: decision } });
  }

  private async runLoop(options: RunOptions): Promise<void> {
    const tools = options.tools ?? [];
    this.clientToolNames = new Set(tools.map((t) => t.name));
    this.executors = new Map(tools.map((t) => [t.name, t.execute]));
    this.error.set(null);
    this.status.set('running');

    try {
      let guard = 0;
      do {
        this.pendingClientCalls = [];
        await this.agent.runAgent(
          {
            tools: tools.map((t) => ({
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            })),
            forwardedProps: options.forwardedProps,
          },
          this.subscriber,
        );

        // Execute any client-side tool calls, then continue the conversation.
        if (this.pendingClientCalls.length > 0) {
          for (const call of this.pendingClientCalls) {
            const exec = this.executors.get(call.name);
            let result = JSON.stringify({ error: 'no executor' });
            if (exec) {
              try {
                result = await exec(safeParse(call.args));
              } catch (e) {
                result = JSON.stringify({ error: String(e) });
              }
            }
            this.agent.addMessage({
              id: newId(),
              role: 'tool',
              content: result,
              toolCallId: call.id,
            } as never);
          }
        }
      } while (this.pendingClientCalls.length > 0 && ++guard < 5);

      this.status.set(this.error() ? 'error' : 'idle');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
      this.status.set('error');
    }
  }

  cancel(): void {
    this.agent.abortRun();
    this.status.set('idle');
  }

  /** Continue generation after a cancel/stop. (feature 1) */
  async continue(options: RunOptions = {}): Promise<void> {
    await this.send('Please continue.', options);
  }

  /** Push local shared-state edits so the next run sees them. (feature 8) */
  setSharedState(state: SharedState): void {
    this.sharedState.set(state);
    this.agent.setState(state as never);
  }
}

function safeParse(json: string): unknown {
  try {
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
}
