import { z } from 'zod';
import { ServerTool } from './tool.types';
import { custom } from '../shared/events';
import { CustomEventName, GenerativeUiPayload } from '../shared/types';

const flightSchema = z.object({
  from: z.string().describe('Departure city or airport'),
  to: z.string().describe('Arrival city or airport'),
});

/** Returns a typed flight object the frontend renders as a flight card. (feature 7) */
export const bookFlightTool: ServerTool<typeof flightSchema> = {
  name: 'bookFlight',
  description: 'Find a flight between two cities. Returns a typed flight card.',
  schema: flightSchema,
  async execute({ from, to }, ctx) {
    const seed = [...(from + to)].reduce((a, c) => a + c.charCodeAt(0), 0);
    const payload: GenerativeUiPayload = {
      kind: 'flight',
      from,
      to,
      flightNo: `AG${100 + (seed % 800)}`,
      departs: `${8 + (seed % 10)}:${(seed % 6) * 10}`.padEnd(5, '0'),
      arrives: `${10 + (seed % 10)}:${(seed % 5) * 10}`.padEnd(5, '0'),
      gate: `${String.fromCharCode(65 + (seed % 6))}${1 + (seed % 30)}`,
      status: 'On time',
    };
    ctx.emit(custom(CustomEventName.GenerativeUi, payload));
    return JSON.stringify(payload);
  },
};

const chartSchema = z.object({
  topic: z.string().describe('What the chart is about, e.g. "weekly sales".'),
});

/** Returns a typed chart object the frontend renders as a bar chart. (feature 7) */
export const showChartTool: ServerTool<typeof chartSchema> = {
  name: 'showChart',
  description: 'Generate a small bar chart of sample data for a topic.',
  schema: chartSchema,
  async execute({ topic }, ctx) {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const seed = [...topic].reduce((a, c) => a + c.charCodeAt(0), 0);
    const payload: GenerativeUiPayload = {
      kind: 'chart',
      title: topic,
      series: labels.map((label, i) => ({ label, value: 20 + ((seed * (i + 3)) % 80) })),
    };
    ctx.emit(custom(CustomEventName.GenerativeUi, payload));
    return JSON.stringify(payload);
  },
};
