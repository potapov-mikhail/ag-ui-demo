import { BaseEvent, EventSchemas, EventType } from '@ag-ui/core';
import { Logger } from '@nestjs/common';

const logger = new Logger('AgUiEvents');

/**
 * Validate an outgoing event against the AG-UI discriminated-union schema before
 * it leaves the server. A malformed payload is logged but still returned so a
 * single bad field never silently breaks the stream.
 */
function validate<T extends BaseEvent>(event: T): T {
  const result = EventSchemas.safeParse(event);
  if (!result.success) {
    logger.warn(
      `Invalid AG-UI event ${event.type}: ${result.error.message}`,
    );
  }
  return event;
}

const now = () => Date.now();

export const runStarted = (threadId: string, runId: string): BaseEvent =>
  validate({ type: EventType.RUN_STARTED, threadId, runId, timestamp: now() } as BaseEvent);

export const runFinished = (threadId: string, runId: string): BaseEvent =>
  validate({ type: EventType.RUN_FINISHED, threadId, runId, timestamp: now() } as BaseEvent);

export const runError = (message: string, code?: string): BaseEvent =>
  validate({ type: EventType.RUN_ERROR, message, code, timestamp: now() } as BaseEvent);

export const textMessageStart = (messageId: string): BaseEvent =>
  validate({
    type: EventType.TEXT_MESSAGE_START,
    messageId,
    role: 'assistant',
    timestamp: now(),
  } as BaseEvent);

export const textMessageContent = (messageId: string, delta: string): BaseEvent =>
  validate({ type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta, timestamp: now() } as BaseEvent);

export const textMessageEnd = (messageId: string): BaseEvent =>
  validate({ type: EventType.TEXT_MESSAGE_END, messageId, timestamp: now() } as BaseEvent);

export const toolCallStart = (
  toolCallId: string,
  toolCallName: string,
  parentMessageId?: string,
): BaseEvent =>
  validate({
    type: EventType.TOOL_CALL_START,
    toolCallId,
    toolCallName,
    parentMessageId,
    timestamp: now(),
  } as BaseEvent);

export const toolCallArgs = (toolCallId: string, delta: string): BaseEvent =>
  validate({ type: EventType.TOOL_CALL_ARGS, toolCallId, delta, timestamp: now() } as BaseEvent);

export const toolCallEnd = (toolCallId: string): BaseEvent =>
  validate({ type: EventType.TOOL_CALL_END, toolCallId, timestamp: now() } as BaseEvent);

export const toolCallResult = (
  messageId: string,
  toolCallId: string,
  content: string,
): BaseEvent =>
  validate({
    type: EventType.TOOL_CALL_RESULT,
    messageId,
    toolCallId,
    content,
    role: 'tool',
    timestamp: now(),
  } as BaseEvent);

export const stateSnapshot = (snapshot: unknown): BaseEvent =>
  validate({ type: EventType.STATE_SNAPSHOT, snapshot, timestamp: now() } as BaseEvent);

export const stateDelta = (delta: unknown[]): BaseEvent =>
  validate({ type: EventType.STATE_DELTA, delta, timestamp: now() } as BaseEvent);

export const stepStarted = (stepName: string): BaseEvent =>
  validate({ type: EventType.STEP_STARTED, stepName, timestamp: now() } as BaseEvent);

export const stepFinished = (stepName: string): BaseEvent =>
  validate({ type: EventType.STEP_FINISHED, stepName, timestamp: now() } as BaseEvent);

export const custom = (name: string, value: unknown): BaseEvent =>
  validate({ type: EventType.CUSTOM, name, value, timestamp: now() } as BaseEvent);

export const reasoningStart = (messageId: string): BaseEvent =>
  validate({
    type: EventType.REASONING_MESSAGE_START,
    messageId,
    role: 'assistant',
    timestamp: now(),
  } as BaseEvent);

export const reasoningContent = (messageId: string, delta: string): BaseEvent =>
  validate({
    type: EventType.REASONING_MESSAGE_CONTENT,
    messageId,
    delta,
    timestamp: now(),
  } as BaseEvent);

export const reasoningEnd = (messageId: string): BaseEvent =>
  validate({ type: EventType.REASONING_MESSAGE_END, messageId, timestamp: now() } as BaseEvent);
