# Backend — AG-UI orchestrator (NestJS)

NestJS app that receives `RunAgentInput` over `POST /agent` and streams AG-UI
events as SSE, translating LM Studio (OpenAI-compatible) deltas and tool calls.

```bash
cp .env.example .env   # optional
npm install
npm run dev            # http://localhost:3000
```

See the [root README](../README.md) for the full setup (LM Studio, env vars, features).

## Structure

- `agent/` — `POST /agent` controller (manual SSE) + `AgentService` orchestration (`Observable<BaseEvent>`)
- `llm/` — `LmStudioService` (OpenAI client, dynamic model resolution, streaming)
- `tools/` — server tools (`getWeather`, `queryItems`, `runLongTask`, `deleteItem`, `bookFlight`, `showChart`) + shared-state tools + registry
- `interrupt/` — in-memory store for paused human-in-the-loop runs
- `shared/` — AG-UI event factories (schema-validated) and shared types
