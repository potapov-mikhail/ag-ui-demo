Построй демонстрационное приложение, показывающее возможности протокола **AG-UI** (Agent–User Interaction Protocol). Действуй поэтапно (фазы ниже), после каждой фазы давай мне рабочий результат и краткое описание, что проверить.

## Общая архитектура

Три слоя:

```
Angular (frontend, @ag-ui/client HttpAgent)
   │  POST /agent  (тело = RunAgentInput) → ответ = SSE-поток событий AG-UI
   ▼
NestJS (backend, оркестратор)
   • принимает RunAgentInput
   • вызывает LM Studio (OpenAI-совместимый) /v1/chat/completions со stream:true
   • транслирует дельты LLM и tool-calls в события AG-UI и стримит их через @ag-ui/encoder
   ▼
LM Studio (локальная LLM, http://localhost:1234/v1)
```

- Связь frontend ↔ backend — **только по протоколу AG-UI** через официальный TypeScript SDK.
- Связь backend ↔ LLM — по OpenAI-совместимому API LM Studio.

## Технологический стек (обязательно)

**Backend:**
- Node.js 20+, TypeScript, **NestJS** (платформа по умолчанию — Express adapter)
- `@ag-ui/core` (типы, `EventType`, `EventSchemas`, `RunAgentInput`, модели сообщений/состояния)
- `@ag-ui/encoder` (кодирование событий в SSE)
- `openai` (npm-клиент, настроенный на baseURL LM Studio)
- `zod` (схемы инструментов и валидация; для DTO можно `nestjs-zod` или `class-validator`)
- структура NestJS: модули `AgentModule`, `ToolsModule`, `LlmModule`; в каждом — контроллеры/провайдеры:
  - `agent/agent.controller.ts` — `POST /agent` (приём `RunAgentInput`, отдача SSE)
  - `agent/agent.service.ts` — оркестрация run, возвращает `Observable<BaseEvent>`
  - `llm/lmstudio.service.ts` — клиент LM Studio (инъектируемый провайдер)
  - `tools/*.tool.ts` — серверные инструменты
- использовать DI NestJS: LLM-клиент, реестр инструментов и конфиг — провайдеры через `@Injectable()`; конфиг через `@nestjs/config`

**Frontend:**
- Angular 18+ (standalone-компоненты, signals, новый control flow `@if/@for`)
- `@ag-ui/client` (`HttpAgent`) и `@ag-ui/core` (типы)
- тонкий сервис-обёртка `AgentService`, который запускает run и кладёт поток событий в signal-стор (история чата, состояние инструментов, shared state)
- по странице/вкладке на каждую группу возможностей (см. ниже)

**LLM:** LM Studio, OpenAI-совместимый сервер на `http://localhost:1234/v1`.
- Модель в запросе бери динамически из `GET /v1/models` (не хардкодь ID — иначе 500).
- `apiKey` — любая непустая строка-заглушка (например `"lm-studio"`).
- Стриминг: `stream: true`, поток SSE-дельт завершается `data: [DONE]`.
- Сделай переменные окружения: `LMSTUDIO_BASE_URL`, `LMSTUDIO_MODEL` (опционально — если пусто, брать первую модель из `/v1/models`).

## Маппинг событий (backend-оркестратор)

На один run эмить корректную последовательность событий AG-UI:
- `RUN_STARTED` (с `threadId`, `runId`) → … → `RUN_FINISHED` (или `RUN_ERROR` при ошибке).
- Текст: `TEXT_MESSAGE_START` → много `TEXT_MESSAGE_CONTENT` (по дельтам LLM) → `TEXT_MESSAGE_END`.
- Инструменты: `TOOL_CALL_START` → `TOOL_CALL_ARGS` (по мере стрима аргументов) → `TOOL_CALL_END`, затем результат.
- Состояние: `STATE_SNAPSHOT` / `STATE_DELTA`.
- Свой тип данных — через кастомное событие.

Валидируй исходящие события схемами из `@ag-ui/core` (`EventSchemas.parse`), чтобы ловить кривые payload'ы.

**Важно по SSE в NestJS:** встроенный декоратор `@Sse()` поддерживает только GET и не читает тело запроса, а AG-UI требует `POST /agent` с телом `RunAgentInput`. Поэтому НЕ используй `@Sse()`. Вместо этого сделай обычный `@Post('agent')`-метод, получи нативный response через `@Res()` (для Express-адаптера — `Response` из `express`, с `passthrough: false`), выстави SSE-заголовки и пиши закодированные события вручную. `AgentService.run()` пусть возвращает `Observable<BaseEvent>`, а контроллер подписывается на него и стримит каждое событие через `EventEncoder` из `@ag-ui/encoder`, закрывая поток на `RUN_FINISHED`/`RUN_ERROR`. Заголовки: `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`; отключи сжатие/буферизацию на этом маршруте. Корректно обрабатывай разрыв соединения клиентом (отписка/отмена run). Включи CORS (`app.enableCors()`) для Angular dev-сервера.

## Возможности AG-UI, которые надо продемонстрировать

Каждую возможность вынеси в отдельную страницу/вкладку Angular. Где возможность зависит от способностей локальной модели — добавь в UI явную пометку и graceful fallback.

1. **Streaming chat** — чат с потоковым выводом токенов, кнопки «отменить» и «продолжить».
2. **Custom events** — свой тип события (например, метрики/трейс), отображается отдельным элементом UI.
3. **Thinking steps** — визуализация промежуточных шагов рассуждения (если используется reasoning-модель; не показывать сырой chain-of-thought, только структурированные шаги/трейс).
4. **Frontend tool calls** — клиент объявляет инструмент (например `changeTheme(color)` или `navigateTo(route)`), агент его вызывает, Angular исполняет в браузере и возвращает результат обратно агенту.
5. **Backend tool rendering** — серверный инструмент (например `getWeather(city)` с моковыми данными, и `queryItems(filter)`), результат рендерится типизированной карточкой.
6. **Tool output streaming** — долгий инструмент (например имитация задачи на 5 секунд) стримит промежуточные логи в реальном времени.
7. **Generative UI (static)** — агент возвращает типизированный объект (карточка погоды / рейса / график), фронт маппит его на готовый Angular-компонент.
8. **Shared state** — типизированный стор, общий между агентом и приложением (например совместно редактируемый список задач или форма). Сервер шлёт `STATE_SNAPSHOT`/`STATE_DELTA`, фронт применяет диффы к signal-стору.
9. **Human-in-the-loop (interrupts)** — перед выполнением «опасного» инструмента run ставится на паузу и ждёт от пользователя approve / edit / reject, затем возобновляется без потери состояния.
10. **Agent steering** — пользователь вмешивается в середине run и перенаправляет агента.
11. **(Stretch) Multimodality** — загрузка изображения в чат; работает только с vision-моделью, иначе понятная заглушка.
12. **(Stretch) Sub-agents** — один агент делегирует подзадачу другому (можно реализовать как два последовательных прохода к LLM с вложенным состоянием и трассировкой).

## Порядок реализации (фазы)

**Фаза 0 — Каркас и транспорт.**
- NestJS-приложение с `AgentModule`; контроллер `POST /agent` принимает `RunAgentInput` и отдаёт **хардкод** поток событий AG-UI (`RUN_STARTED` → пара `TEXT_MESSAGE_CONTENT` → `RUN_FINISHED`) через `@ag-ui/encoder`, **без обращения к LLM**. `AgentService.run()` возвращает `Observable<BaseEvent>`, контроллер стримит его как SSE (см. примечание про SSE выше).
- Angular: `AgentService` поверх `HttpAgent`, простой чат-компонент, signal-стор истории сообщений.
- Критерий готовности: события видны в Network/DevTools, текст стримится в UI.

**Фаза 1 — Реальный LLM-стриминг.**
- Подключи LM Studio в `LlmModule` (`llm/lmstudio.service.ts`), маппинг OpenAI-дельт → `TEXT_MESSAGE_CONTENT`.
- Закрывает возможности 1 и 2 (custom events добавь как трассировку токенов/таймингов).

**Фаза 2 — Инструменты.**
- Backend-инструмент (`getWeather`, `queryItems`) в `ToolsModule` с tool-loop: LLM просит вызов → сервис исполняет → результат обратно в LLM → финальный ответ. (возможности 5, 6)
- Frontend-инструмент с обратным каналом результата (возможность 4).
- Учти: tool calling требует tool-capable модели; если модель не поддерживает — покажи понятное сообщение.

**Фаза 3 — Generative UI + Shared state.** (возможности 7, 8)

**Фаза 4 — Human-in-the-loop + steering.** (возможности 9, 10) — аккуратно реализуй паузу/возобновление run.

**Фаза 5 — Stretch.** (возможности 3, 11, 12) — реализуй по возможности, не блокируй на этом основной функционал.

## Требования к качеству

- Весь код на TypeScript, строгий режим (`strict: true`).
- Frontend строй по современным практикам Angular: standalone-компоненты, signals для состояния, без NgModules, разумная декомпозиция.
- README с инструкцией: как поднять LM Studio (включить сервер, загрузить модель), как запустить backend и frontend, какие env-переменные нужны, какие модели рекомендуются под какие фичи (tool-capable instruct, reasoning, vision).
- `.env.example` для backend.
- Скрипты `npm run dev` для backend и frontend.
- Обработка ошибок: `RUN_ERROR` при сбое LLM/инструмента, понятные сообщения в UI, недоступность LM Studio не должна ронять сервер (обрабатывай через exception filter / try-catch в сервисе).
- Никаких секретов в коде; LM Studio локальный, ключ — заглушка.

## Старт

Сначала покажи мне предложенную структуру каталогов и `package.json` обоих приложений, дождись подтверждения, затем реализуй Фазу 0. После каждой фазы — короткий чек-лист «что проверить вручную».
