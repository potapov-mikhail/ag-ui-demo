import { Routes } from '@angular/router';

export interface FeatureLink {
  path: string;
  label: string;
  num: number;
}

/** Ordered feature pages — also used to build the sidebar nav. */
export const FEATURES: FeatureLink[] = [
  { path: 'chat', label: 'Streaming chat', num: 1 },
  { path: 'custom-events', label: 'Custom events', num: 2 },
  { path: 'thinking', label: 'Thinking steps', num: 3 },
  { path: 'frontend-tools', label: 'Frontend tool calls', num: 4 },
  { path: 'backend-tools', label: 'Backend tool rendering', num: 5 },
  { path: 'tool-streaming', label: 'Tool output streaming', num: 6 },
  { path: 'generative-ui', label: 'Generative UI', num: 7 },
  { path: 'shared-state', label: 'Shared state', num: 8 },
  { path: 'hitl', label: 'Human-in-the-loop', num: 9 },
  { path: 'steering', label: 'Agent steering', num: 10 },
  { path: 'multimodal', label: 'Multimodality', num: 11 },
  { path: 'sub-agents', label: 'Sub-agents', num: 12 },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'chat' },
  { path: 'chat', loadComponent: () => import('./features/chat/chat.page').then((m) => m.ChatPage) },
  {
    path: 'custom-events',
    loadComponent: () => import('./features/custom-events/custom-events.page').then((m) => m.CustomEventsPage),
  },
  {
    path: 'thinking',
    loadComponent: () => import('./features/thinking/thinking.page').then((m) => m.ThinkingPage),
  },
  {
    path: 'frontend-tools',
    loadComponent: () => import('./features/frontend-tools/frontend-tools.page').then((m) => m.FrontendToolsPage),
  },
  {
    path: 'backend-tools',
    loadComponent: () => import('./features/backend-tools/backend-tools.page').then((m) => m.BackendToolsPage),
  },
  {
    path: 'tool-streaming',
    loadComponent: () => import('./features/tool-streaming/tool-streaming.page').then((m) => m.ToolStreamingPage),
  },
  {
    path: 'generative-ui',
    loadComponent: () => import('./features/generative-ui/generative-ui.page').then((m) => m.GenerativeUiPage),
  },
  {
    path: 'shared-state',
    loadComponent: () => import('./features/shared-state/shared-state.page').then((m) => m.SharedStatePage),
  },
  { path: 'hitl', loadComponent: () => import('./features/hitl/hitl.page').then((m) => m.HitlPage) },
  {
    path: 'steering',
    loadComponent: () => import('./features/steering/steering.page').then((m) => m.SteeringPage),
  },
  {
    path: 'multimodal',
    loadComponent: () => import('./features/multimodal/multimodal.page').then((m) => m.MultimodalPage),
  },
  {
    path: 'sub-agents',
    loadComponent: () => import('./features/sub-agents/sub-agents.page').then((m) => m.SubAgentsPage),
  },
  { path: '**', redirectTo: 'chat' },
];
