import { z } from 'zod';
import { ServerTool } from './tool.types';

const schema = z.object({
  filter: z
    .string()
    .optional()
    .describe('Optional substring to filter item names, case-insensitive.'),
  maxResults: z.number().int().positive().max(20).optional(),
});

interface Item {
  id: string;
  name: string;
  category: string;
  price: number;
  inStock: boolean;
}

const CATALOG: Item[] = [
  { id: 'sku-1', name: 'Mechanical Keyboard', category: 'Peripherals', price: 89, inStock: true },
  { id: 'sku-2', name: 'Wireless Mouse', category: 'Peripherals', price: 39, inStock: true },
  { id: 'sku-3', name: '27" 4K Monitor', category: 'Displays', price: 329, inStock: false },
  { id: 'sku-4', name: 'USB-C Dock', category: 'Accessories', price: 129, inStock: true },
  { id: 'sku-5', name: 'Noise-cancelling Headphones', category: 'Audio', price: 199, inStock: true },
  { id: 'sku-6', name: 'Webcam 1080p', category: 'Peripherals', price: 59, inStock: false },
];

/** Mock catalog query. Returns typed items the frontend renders as a table. */
export const queryItemsTool: ServerTool<typeof schema> = {
  name: 'queryItems',
  description: 'Query the product catalog. Optionally filter by a name substring.',
  schema,
  async execute({ filter, maxResults }) {
    const f = filter?.toLowerCase().trim();
    let items = f
      ? CATALOG.filter((i) => i.name.toLowerCase().includes(f) || i.category.toLowerCase().includes(f))
      : CATALOG;
    if (maxResults) items = items.slice(0, maxResults);
    return JSON.stringify({ count: items.length, items });
  },
};
