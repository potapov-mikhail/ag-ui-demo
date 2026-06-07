/** UI-facing mirror of the backend custom-event payloads and shared state. */

export interface MetricsPayload {
  model: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  elapsedMs: number;
}

export interface ToolLogPayload {
  toolCallId: string;
  toolName: string;
  line: string;
  progress?: number;
}

export interface InterruptPayload {
  interruptId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
  message: string;
}

export interface SubAgentTracePayload {
  agent: string;
  phase: 'start' | 'finish';
  detail: string;
}

export interface SharedTask {
  id: string;
  title: string;
  done: boolean;
}

export interface SharedState {
  tasks: SharedTask[];
}

export type GenerativeUiPayload =
  | { kind: 'weather'; city: string; tempC: number; condition: string; humidity: number; windKph: number }
  | {
      kind: 'flight';
      from: string;
      to: string;
      flightNo: string;
      departs: string;
      arrives: string;
      gate: string;
      status: string;
    }
  | { kind: 'chart'; title: string; series: { label: string; value: number }[] };

export interface ResumeDecision {
  interruptId: string;
  decision: 'approve' | 'reject' | 'edit';
  editedArgs?: unknown;
}

/** A tool call observed during a run, for the tool-call inspector UI. */
export interface ToolCallView {
  id: string;
  name: string;
  args: string;
  result?: string;
  status: 'running' | 'done';
}

/** A chat message for display. */
export interface UiMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
}

/** A client-side tool the browser executes when the agent calls it. (feature 4) */
export interface ClientTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (args: any) => Promise<string> | string;
}
