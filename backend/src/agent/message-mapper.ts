import { Message } from '@ag-ui/core';
import { ChatMessage } from '../llm/lmstudio.service';
import OpenAI from 'openai';

type UserContentPart = OpenAI.Chat.ChatCompletionContentPart;

/** Map AG-UI multimodal user content (string | parts[]) to OpenAI content. */
function mapUserContent(content: unknown): string | UserContentPart[] {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts: UserContentPart[] = [];
  for (const part of content as Array<Record<string, any>>) {
    if (part?.type === 'text') {
      parts.push({ type: 'text', text: String(part.text ?? '') });
    } else if (part?.type === 'image' && part.source) {
      const src = part.source as Record<string, any>;
      const url =
        src.type === 'url'
          ? String(src.value)
          : `data:${src.mimeType ?? 'image/png'};base64,${src.value}`;
      parts.push({ type: 'image_url', image_url: { url } });
    }
  }
  return parts.length ? parts : '';
}

/** Convert AG-UI messages into OpenAI-compatible chat messages. */
export function toOpenAiMessages(messages: Message[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const m of messages) {
    switch (m.role) {
      case 'system':
      case 'developer':
        out.push({ role: 'system', content: String(m.content ?? '') });
        break;
      case 'user':
        out.push({ role: 'user', content: mapUserContent(m.content) });
        break;
      case 'assistant': {
        const toolCalls = m.toolCalls?.map((tc) => ({
          id: tc.id,
          type: 'function' as const,
          function: { name: tc.function.name, arguments: tc.function.arguments },
        }));
        out.push({
          role: 'assistant',
          content: m.content ?? '',
          ...(toolCalls && toolCalls.length ? { tool_calls: toolCalls } : {}),
        });
        break;
      }
      case 'tool':
        out.push({ role: 'tool', content: m.content, tool_call_id: m.toolCallId });
        break;
    }
  }
  return out;
}
