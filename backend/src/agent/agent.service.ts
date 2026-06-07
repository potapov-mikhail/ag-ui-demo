import { Injectable, Logger } from '@nestjs/common';
import { BaseEvent, RunAgentInput } from '@ag-ui/core';
import { Observable } from 'rxjs';
import { randomUUID } from 'crypto';
import { ChatMessage, LmStudioService } from '../llm/lmstudio.service';
import { ToolRegistryService } from '../tools/tool-registry.service';
import { InterruptService } from '../interrupt/interrupt.service';
import { toOpenAiMessages } from './message-mapper';
import {
  applyStateTool,
  isStateTool,
  stateToolDefs,
} from '../tools/state-tools';
import {
  custom,
  reasoningContent,
  reasoningEnd,
  reasoningStart,
  runError,
  runFinished,
  runStarted,
  stateDelta,
  stateSnapshot,
  stepFinished,
  stepStarted,
  textMessageContent,
  textMessageEnd,
  textMessageStart,
  toolCallArgs,
  toolCallEnd,
  toolCallResult,
  toolCallStart,
} from '../shared/events';
import {
  CustomEventName,
  InterruptPayload,
  MetricsPayload,
  ResumeDecision,
  SharedState,
  SubAgentTracePayload,
} from '../shared/types';

type Emit = (event: BaseEvent) => void;

interface CollectedToolCall {
  id: string;
  name: string;
  args: string;
}

interface TurnResult {
  messageId: string;
  text: string;
  toolCalls: CollectedToolCall[];
  promptTokens: number;
  completionTokens: number;
}

const MAX_TOOL_ITERATIONS = 6;

const SYSTEM_PROMPT = `You are the AG-UI demo agent. Be concise and helpful.
You can call tools when they help: getWeather, queryItems, bookFlight, showChart,
runLongTask (for slow jobs), deleteItem (destructive), and task tools
(addTask/toggleTask/removeTask/clearTasks) that edit a shared task list.
The user may also expose client-side tools (e.g. changeTheme, navigateTo) — call
them when the user asks to change the UI. Prefer a single tool call per turn.`;

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private readonly llm: LmStudioService,
    private readonly tools: ToolRegistryService,
    private readonly interrupts: InterruptService,
  ) {}

  run(input: RunAgentInput): Observable<BaseEvent> {
    return new Observable<BaseEvent>((subscriber) => {
      const abort = new AbortController();
      let closed = false;
      const emit: Emit = (event) => {
        if (!closed) subscriber.next(event);
      };

      void (async () => {
        try {
          if (!input?.threadId || !input?.runId) {
            throw new Error('Invalid RunAgentInput: threadId and runId are required.');
          }
          emit(runStarted(input.threadId, input.runId));
          await this.execute(input, emit, abort.signal);
          emit(runFinished(input.threadId, input.runId));
        } catch (err) {
          if (abort.signal.aborted) {
            this.logger.log(`Run ${input?.runId ?? '?'} aborted by client`);
          } else {
            const message = err instanceof Error ? err.message : String(err);
            this.logger.error(`Run ${input?.runId ?? '?'} failed: ${message}`);
            emit(runError(message));
          }
        } finally {
          closed = true;
          subscriber.complete();
        }
      })();

      return () => {
        closed = true;
        abort.abort();
      };
    });
  }

  /** Dispatch to the right orchestration mode based on forwardedProps. */
  private async execute(input: RunAgentInput, emit: Emit, signal: AbortSignal): Promise<void> {
    const fwd = (input.forwardedProps ?? {}) as Record<string, unknown>;

    if (fwd.resume) {
      await this.resumeFromInterrupt(input, fwd.resume as ResumeDecision, emit, signal);
      return;
    }

    if (fwd.subAgents === true) {
      await this.runWithSubAgents(input, emit, signal);
      return;
    }

    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...toOpenAiMessages(input.messages),
    ];
    const state: SharedState = {
      tasks: Array.isArray((input.state as SharedState)?.tasks)
        ? [...(input.state as SharedState).tasks]
        : [],
    };
    emit(stateSnapshot(state));

    await this.toolLoop(input, messages, state, emit, signal);
  }

  /**
   * Core tool loop: stream a turn, run any requested server/state tools, and
   * loop until the model produces a final answer with no tool calls.
   * Client-side tools (declared in input.tools but not server tools) end the run
   * so the browser can execute them and resume with the result.
   */
  private async toolLoop(
    input: RunAgentInput,
    messages: ChatMessage[],
    state: SharedState,
    emit: Emit,
    signal: AbortSignal,
  ): Promise<void> {
    const start = Date.now();
    let promptTokens = 0;
    let completionTokens = 0;

    const clientToolNames = new Set((input.tools ?? []).map((t) => t.name));
    const toolDefs = [
      ...this.tools.toOpenAiTools(),
      ...stateToolDefs(),
      ...(input.tools ?? []).map((t) => ({
        type: 'function' as const,
        function: {
          name: t.name,
          description: t.description,
          parameters: (t.parameters ?? { type: 'object', properties: {} }) as Record<
            string,
            unknown
          >,
        },
      })),
    ];

    for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
      const turn = await this.streamTurn(messages, toolDefs, emit, signal);
      promptTokens += turn.promptTokens;
      completionTokens += turn.completionTokens;

      if (turn.toolCalls.length === 0) {
        break; // final answer already streamed as text
      }

      // Record the assistant turn (with its tool calls) for the next LLM round.
      messages.push({
        role: 'assistant',
        content: turn.text,
        tool_calls: turn.toolCalls.map((tc) => ({
          id: tc.id,
          type: 'function',
          function: { name: tc.name, arguments: tc.args || '{}' },
        })),
      });

      let awaitingClient = false;
      for (const call of turn.toolCalls) {
        if (signal.aborted) return;
        const args = safeParse(call.args);

        const serverTool = this.tools.get(call.name);
        if (serverTool?.dangerous) {
          this.pauseForApproval(input, messages, call, args, emit);
          this.emitMetrics(emit, start, promptTokens, completionTokens);
          return; // run finishes; user must approve to resume
        }

        if (serverTool) {
          const result = await serverTool.execute(args, { toolCallId: call.id, emit, signal });
          emit(toolCallResult(randomUUID(), call.id, result));
          messages.push({ role: 'tool', tool_call_id: call.id, content: result });
        } else if (isStateTool(call.name)) {
          const { result, patch } = applyStateTool(call.name, args, state);
          if (patch.length) emit(stateDelta(patch));
          emit(toolCallResult(randomUUID(), call.id, result));
          messages.push({ role: 'tool', tool_call_id: call.id, content: result });
        } else if (clientToolNames.has(call.name)) {
          awaitingClient = true; // browser will execute and resume
        } else {
          const msg = JSON.stringify({ error: `Unknown tool: ${call.name}` });
          emit(toolCallResult(randomUUID(), call.id, msg));
          messages.push({ role: 'tool', tool_call_id: call.id, content: msg });
        }
      }

      if (awaitingClient) break;
    }

    this.emitMetrics(emit, start, promptTokens, completionTokens);
  }

  /** Stream a single assistant turn, emitting text/reasoning/tool-call events. */
  private async streamTurn(
    messages: ChatMessage[],
    toolDefs: ReturnType<ToolRegistryService['toOpenAiTools']>,
    emit: Emit,
    signal: AbortSignal,
  ): Promise<TurnResult> {
    const stream = await this.llm.streamChat({ messages, tools: toolDefs, signal });

    const messageId = randomUUID();
    const reasoningId = randomUUID();
    let text = '';
    let textStarted = false;
    let reasoningStarted = false;
    let promptTokens = 0;
    let completionTokens = 0;
    const toolAcc = new Map<number, CollectedToolCall & { started: boolean }>();

    for await (const chunk of stream) {
      if (signal.aborted) break;
      const choice = chunk.choices?.[0];
      const delta = choice?.delta as
        | (Record<string, any> & { content?: string; tool_calls?: any[] })
        | undefined;
      if (chunk.usage) {
        promptTokens = chunk.usage.prompt_tokens ?? promptTokens;
        completionTokens = chunk.usage.completion_tokens ?? completionTokens;
      }
      if (!delta) continue;

      // Reasoning / thinking deltas (LM Studio exposes reasoning_content).
      const reasoning = delta.reasoning_content as string | undefined;
      if (reasoning) {
        if (!reasoningStarted) {
          emit(reasoningStart(reasoningId));
          reasoningStarted = true;
        }
        emit(reasoningContent(reasoningId, reasoning));
      }

      if (delta.content) {
        if (!textStarted) {
          emit(textMessageStart(messageId));
          textStarted = true;
        }
        text += delta.content;
        emit(textMessageContent(messageId, delta.content));
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const idx = tc.index ?? 0;
          const acc = toolAcc.get(idx) ?? { id: '', name: '', args: '', started: false };
          if (tc.id) acc.id = tc.id;
          if (tc.function?.name) acc.name += tc.function.name;
          if (!acc.started && acc.id && acc.name) {
            emit(toolCallStart(acc.id, acc.name, messageId));
            acc.started = true;
          }
          if (tc.function?.arguments) {
            acc.args += tc.function.arguments;
            if (acc.started) emit(toolCallArgs(acc.id, tc.function.arguments));
          }
          toolAcc.set(idx, acc);
        }
      }
    }

    if (reasoningStarted) emit(reasoningEnd(reasoningId));
    if (textStarted) emit(textMessageEnd(messageId));

    const toolCalls: CollectedToolCall[] = [];
    for (const acc of toolAcc.values()) {
      if (!acc.id) continue;
      if (!acc.started) {
        emit(toolCallStart(acc.id, acc.name || 'tool', messageId));
        if (acc.args) emit(toolCallArgs(acc.id, acc.args));
      }
      emit(toolCallEnd(acc.id));
      toolCalls.push({ id: acc.id, name: acc.name || 'tool', args: acc.args });
    }

    return { messageId, text, toolCalls, promptTokens, completionTokens };
  }

  private pauseForApproval(
    input: RunAgentInput,
    messages: ChatMessage[],
    call: CollectedToolCall,
    args: unknown,
    emit: Emit,
  ): void {
    const interruptId = randomUUID();
    this.interrupts.save({
      interruptId,
      threadId: input.threadId,
      toolCallId: call.id,
      toolName: call.name,
      args,
      messages,
      createdAt: Date.now(),
    });
    const payload: InterruptPayload = {
      interruptId,
      toolCallId: call.id,
      toolName: call.name,
      args,
      message: `Approve calling "${call.name}" with these arguments?`,
    };
    emit(custom(CustomEventName.Interrupt, payload));
  }

  /** Resume a paused run after the user approves / edits / rejects a tool. */
  private async resumeFromInterrupt(
    input: RunAgentInput,
    decision: ResumeDecision,
    emit: Emit,
    signal: AbortSignal,
  ): Promise<void> {
    const pending = this.interrupts.take(decision.interruptId);
    if (!pending) {
      emit(runError('This approval request has expired or was already handled.'));
      return;
    }

    const messages = pending.messages;
    const state: SharedState = {
      tasks: Array.isArray((input.state as SharedState)?.tasks)
        ? [...(input.state as SharedState).tasks]
        : [],
    };

    if (decision.decision === 'reject') {
      const result = JSON.stringify({ status: 'rejected', tool: pending.toolName });
      emit(toolCallResult(randomUUID(), pending.toolCallId, result));
      messages.push({ role: 'tool', tool_call_id: pending.toolCallId, content: result });
    } else {
      const tool = this.tools.get(pending.toolName);
      const args = decision.decision === 'edit' ? decision.editedArgs : pending.args;
      const result = tool
        ? await tool.execute(args, { toolCallId: pending.toolCallId, emit, signal })
        : JSON.stringify({ error: 'tool no longer available' });
      emit(toolCallResult(randomUUID(), pending.toolCallId, result));
      messages.push({ role: 'tool', tool_call_id: pending.toolCallId, content: result });
    }

    // Continue the loop so the model can produce a final answer.
    await this.toolLoop(input, messages, state, emit, signal);
  }

  /** Two-pass planner→worker delegation with step + trace events. (feature 12) */
  private async runWithSubAgents(
    input: RunAgentInput,
    emit: Emit,
    signal: AbortSignal,
  ): Promise<void> {
    const start = Date.now();
    const userMessages = toOpenAiMessages(input.messages);
    const lastUser = [...userMessages].reverse().find((m) => m.role === 'user');
    const task = typeof lastUser?.content === 'string' ? lastUser.content : 'the task';

    const trace = (agent: string, phase: 'start' | 'finish', detail: string) =>
      emit(custom(CustomEventName.SubAgentTrace, { agent, phase, detail } as SubAgentTracePayload));

    // Planner
    emit(stepStarted('planner'));
    trace('planner', 'start', `Planning approach for: ${task}`);
    const plan = await this.streamTurn(
      [
        {
          role: 'system',
          content:
            'You are the PLANNER sub-agent. Produce a short numbered plan (2-4 steps) to answer the user. Do not solve it yet.',
        },
        ...userMessages,
      ],
      [],
      emit,
      signal,
    );
    trace('planner', 'finish', 'Plan ready');
    emit(stepFinished('planner'));

    // Worker
    emit(stepStarted('worker'));
    trace('worker', 'start', 'Executing the plan');
    await this.streamTurn(
      [
        {
          role: 'system',
          content:
            'You are the WORKER sub-agent. Execute the plan below and give the final answer to the user.',
        },
        ...userMessages,
        { role: 'assistant', content: `Plan:\n${plan.text}` },
      ],
      [],
      emit,
      signal,
    );
    trace('worker', 'finish', 'Done');
    emit(stepFinished('worker'));

    this.emitMetrics(emit, start, plan.promptTokens, plan.completionTokens);
  }

  private emitMetrics(emit: Emit, start: number, promptTokens: number, completionTokens: number): void {
    const payload: MetricsPayload = {
      model: this.llm.currentModel,
      promptTokens: promptTokens || undefined,
      completionTokens: completionTokens || undefined,
      totalTokens: promptTokens + completionTokens || undefined,
      elapsedMs: Date.now() - start,
    };
    emit(custom(CustomEventName.Metrics, payload));
  }
}

function safeParse(json: string): unknown {
  try {
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
}
