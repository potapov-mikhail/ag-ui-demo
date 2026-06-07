# Frontend — AG-UI demo (Angular 22)

Standalone Angular app (signals, no NgModules) with one page per AG-UI feature.
Talks to the backend only via the `@ag-ui/client` `HttpAgent`.

```bash
npm install
npm run dev            # http://localhost:4200
```

The backend must be running on `http://localhost:3000` (see the [root README](../README.md)).

## Structure

- `core/agent-client.ts` — wraps one `HttpAgent`, projects its event stream into signals, handles the frontend-tool loop and resume
- `core/theme.service.ts` — applies themes (driven by the `changeTheme` client tool)
- `shared/` — reusable `ChatPanel`, `GenerativeView`, `ToolCallsView`
- `features/<name>/<name>.page.ts` — one lazily-loaded page per feature (see the sidebar)
