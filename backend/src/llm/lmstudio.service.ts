import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export type ChatMessage = OpenAI.Chat.ChatCompletionMessageParam;
export type ChatTool = OpenAI.Chat.ChatCompletionTool;
export type ChatChunk = OpenAI.Chat.ChatCompletionChunk;

export interface StreamChatParams {
  messages: ChatMessage[];
  tools?: ChatTool[];
  signal?: AbortSignal;
}

/**
 * Thin wrapper around the OpenAI-compatible LM Studio server.
 * The model id is resolved dynamically from /v1/models unless LMSTUDIO_MODEL is set.
 */
@Injectable()
export class LmStudioService {
  private readonly logger = new Logger(LmStudioService.name);
  private readonly client: OpenAI;
  private readonly configuredModel: string;
  private resolvedModel?: string;

  constructor(config: ConfigService) {
    const baseURL = config.get<string>('lmstudio.baseUrl')!;
    this.configuredModel = config.get<string>('lmstudio.model') ?? '';
    // apiKey is a non-empty stub — LM Studio ignores it but the SDK requires one.
    this.client = new OpenAI({ baseURL, apiKey: 'lm-studio' });
  }

  /** The model id used for the last/next request (best-effort, for metrics). */
  get currentModel(): string {
    return this.resolvedModel ?? this.configuredModel ?? 'unknown';
  }

  async resolveModel(): Promise<string> {
    if (this.configuredModel) {
      this.resolvedModel = this.configuredModel;
      return this.configuredModel;
    }
    if (this.resolvedModel) return this.resolvedModel;
    const models = await this.client.models.list();
    const first = models.data?.[0]?.id;
    if (!first) {
      throw new Error('LM Studio returned no models. Load a model and enable the server.');
    }
    this.logger.log(`Resolved LM Studio model: ${first}`);
    this.resolvedModel = first;
    return first;
  }

  async streamChat(
    params: StreamChatParams,
  ): Promise<AsyncIterable<ChatChunk>> {
    const model = await this.resolveModel();
    return this.client.chat.completions.create(
      {
        model,
        messages: params.messages,
        tools: params.tools && params.tools.length > 0 ? params.tools : undefined,
        stream: true,
        stream_options: { include_usage: true },
      },
      { signal: params.signal },
    );
  }
}
