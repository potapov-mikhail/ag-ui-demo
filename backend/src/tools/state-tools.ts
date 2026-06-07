import { z } from 'zod';
import { ChatTool } from '../llm/lmstudio.service';
import { SharedState, SharedTask } from '../shared/types';

export interface JsonPatchOp {
  op: 'add' | 'replace' | 'remove';
  path: string;
  value?: unknown;
}

const addSchema = z.object({ title: z.string().describe('Task title') });
const idSchema = z.object({ id: z.string().describe('Task id') });
const emptySchema = z.object({});

const STATE_TOOLS = {
  addTask: { description: 'Add a task to the shared task list.', schema: addSchema },
  toggleTask: { description: 'Toggle a task done/undone by id.', schema: idSchema },
  removeTask: { description: 'Remove a task from the shared list by id.', schema: idSchema },
  clearTasks: { description: 'Remove all tasks from the shared list.', schema: emptySchema },
} as const;

export type StateToolName = keyof typeof STATE_TOOLS;

export function isStateTool(name: string): name is StateToolName {
  return name in STATE_TOOLS;
}

export function stateToolDefs(): ChatTool[] {
  return (Object.keys(STATE_TOOLS) as StateToolName[]).map((name) => ({
    type: 'function',
    function: {
      name,
      description: STATE_TOOLS[name].description,
      parameters: z.toJSONSchema(STATE_TOOLS[name].schema, { target: 'draft-7' }) as Record<
        string,
        unknown
      >,
    },
  }));
}

/**
 * Apply a state tool to the working copy of shared state, mutating it in place,
 * and return both a human-readable result and the JSON Patch describing the change.
 */
export function applyStateTool(
  name: StateToolName,
  args: unknown,
  state: SharedState,
): { result: string; patch: JsonPatchOp[] } {
  switch (name) {
    case 'addTask': {
      const { title } = addSchema.parse(args);
      const task: SharedTask = { id: `t-${Date.now()}-${state.tasks.length}`, title, done: false };
      state.tasks.push(task);
      return {
        result: JSON.stringify({ added: task }),
        patch: [{ op: 'add', path: '/tasks/-', value: task }],
      };
    }
    case 'toggleTask': {
      const { id } = idSchema.parse(args);
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx < 0) return { result: JSON.stringify({ error: 'not found', id }), patch: [] };
      state.tasks[idx].done = !state.tasks[idx].done;
      return {
        result: JSON.stringify({ toggled: state.tasks[idx] }),
        patch: [{ op: 'replace', path: `/tasks/${idx}/done`, value: state.tasks[idx].done }],
      };
    }
    case 'removeTask': {
      const { id } = idSchema.parse(args);
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx < 0) return { result: JSON.stringify({ error: 'not found', id }), patch: [] };
      state.tasks.splice(idx, 1);
      return {
        result: JSON.stringify({ removed: id }),
        patch: [{ op: 'remove', path: `/tasks/${idx}` }],
      };
    }
    case 'clearTasks': {
      state.tasks = [];
      return { result: JSON.stringify({ cleared: true }), patch: [{ op: 'replace', path: '/tasks', value: [] }] };
    }
  }
}
