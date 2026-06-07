# AG-UI Demo

A demo app showcasing the [AG-UI protocol](https://github.com/ag-ui-protocol) (Agent–User Interaction Protocol) end to end:

```
Angular (@ag-ui/client HttpAgent)
   │  POST /agent  (body = RunAgentInput) → SSE stream of AG-UI events
   ▼
NestJS orchestrator
   • receives RunAgentInput
   • calls LM Studio (OpenAI-compatible) /v1/chat/completions (stream:true)
   • maps LLM deltas & tool calls to AG-UI events, streams them via @ag-ui/encoder
   ▼
LM Studio (local LLM, http://localhost:1234/v1)
```

Frontend ↔ backend speak **only** AG-UI (official TypeScript SDK). Backend ↔ LLM uses the OpenAI-compatible LM Studio API.

## Features demonstrated

Each is a separate page in the Angular app:

| # | Feature | Notes |
|---|---------|-------|
| 1 | Streaming chat | Token streaming, Cancel & Continue |
| 2 | Custom events | Typed `CUSTOM` events (metrics, trace) rendered as UI |
| 3 | Thinking steps | Reasoning stream → collapsible trace (reasoning-model dependent) |
| 4 | Frontend tool calls | `changeTheme` / `navigateTo` executed in the browser |
| 5 | Backend tool rendering | `getWeather` / `queryItems` → typed cards/tables |
| 6 | Tool output streaming | Long task streams progress logs live |
| 7 | Generative UI | Typed weather/flight/chart payload → Angular component |
| 8 | Shared state | Collaborative task list via `STATE_SNAPSHOT`/`STATE_DELTA` |
| 9 | Human-in-the-loop | Dangerous tool pauses for approve/edit/reject |
| 10 | Agent steering | Redirect the agent mid-run |
| 11 | Multimodality (stretch) | Image upload (vision-model dependent) |
| 12 | Sub-agents (stretch) | Planner → worker delegation with trace |

## Prerequisites

- Node.js 20+ (built/tested on 24).
- [LM Studio](https://lmstudio.ai/) with a model loaded and the local server enabled.

## 1. Start LM Studio

1. Open LM Studio → **Developer / Local Server** tab.
2. Download/load a model. Recommendations by feature:
   - **Tool-capable instruct model** (for features 4–9, e.g. a Qwen/Llama instruct, or `gemma-4-e4b-it`) — required for tool calling.
   - **Reasoning model** (for feature 3 thinking steps) — one that emits `reasoning_content`.
   - **Vision model** (for feature 11, e.g. `gemma-4-e4b-it`) — required for image input.
3. Click **Start Server**. It listens on `http://localhost:1234/v1`.

The backend picks the model dynamically from `GET /v1/models` (no hardcoded id), unless you pin `LMSTUDIO_MODEL`.

## 2. Backend (NestJS)

```bash
cd backend
cp .env.example .env      # optional; defaults work for a local LM Studio
npm install
npm run dev               # http://localhost:3000  (POST /agent)
```

Env vars (`backend/.env`):

| Var | Default | Meaning |
|-----|---------|---------|
| `PORT` | `3000` | Orchestrator port |
| `LMSTUDIO_BASE_URL` | `http://localhost:1234/v1` | LM Studio endpoint |
| `LMSTUDIO_MODEL` | _(empty)_ | Pin a model id; empty → first from `/v1/models` |

The API key is a non-empty stub (`lm-studio`); LM Studio ignores it. No real secrets anywhere.

## 3. Frontend (Angular)

```bash
cd frontend
npm install
npm run dev               # http://localhost:4200
```

Open http://localhost:4200 and pick a feature from the sidebar.

## Notes & graceful degradation

- If **LM Studio is down or returns no model**, runs emit `RUN_ERROR` and the UI shows the message — the backend stays up.
- **Tool calling** requires a tool-capable model. With a model that won't emit tool calls, tool-driven features simply answer in text.
- **Thinking** and **Multimodality** depend on reasoning / vision models respectively; the pages note this and degrade gracefully.

## Project layout

```
backend/   NestJS orchestrator (AgentModule, LlmModule, ToolsModule, InterruptService)
frontend/  Angular 22 app (standalone components, signals, one page per feature)
docs/      plan.md (original brief)
```
