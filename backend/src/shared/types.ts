/**
 * Well-known names for AG-UI CUSTOM events used across this demo. The frontend
 * switches on `event.name` to render the right widget.
 */
export const CustomEventName = {
  /** Per-run metrics: model id, token counts, elapsed ms. (feature 2) */
  Metrics: 'metrics',
  /** Streamed progress line from a long-running tool. (feature 6) */
  ToolLog: 'tool_log',
  /** A run was paused awaiting human approval of a dangerous tool. (feature 9) */
  Interrupt: 'interrupt',
  /** Generative-UI payload: a typed object the frontend maps to a component. (feature 7) */
  GenerativeUi: 'generative_ui',
  /** Sub-agent delegation trace entry. (feature 12) */
  SubAgentTrace: 'subagent_trace',
} as const;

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

/** Shared-state store: a collaborative task list. (feature 8) */
export interface SharedTask {
  id: string;
  title: string;
  done: boolean;
}

export interface SharedState {
  tasks: SharedTask[];
}

/** Generative-UI typed payloads. (feature 7) */
export type GenerativeUiPayload =
  | { kind: 'weather'; city: string; tempC: number; condition: string; humidity: number; windKph: number }
  | { kind: 'flight'; from: string; to: string; flightNo: string; departs: string; arrives: string; gate: string; status: string }
  | { kind: 'chart'; title: string; series: { label: string; value: number }[] };

/** Decision the user makes on a human-in-the-loop interrupt. (feature 9) */
export interface ResumeDecision {
  interruptId: string;
  decision: 'approve' | 'reject' | 'edit';
  editedArgs?: unknown;
}
