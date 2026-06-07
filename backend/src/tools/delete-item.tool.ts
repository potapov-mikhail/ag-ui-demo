import { z } from 'zod';
import { ServerTool } from './tool.types';

const schema = z.object({
  id: z.string().describe('Id of the item to delete, e.g. "sku-3".'),
});

/**
 * A "dangerous" tool: the orchestrator pauses the run for human approval before
 * this ever executes. (feature 9 — human-in-the-loop)
 */
export const deleteItemTool: ServerTool<typeof schema> = {
  name: 'deleteItem',
  description: 'Permanently delete an item from the catalog by id. This is irreversible.',
  schema,
  dangerous: true,
  async execute({ id }) {
    return JSON.stringify({ status: 'deleted', id });
  },
};
