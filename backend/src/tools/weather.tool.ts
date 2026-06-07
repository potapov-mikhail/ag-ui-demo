import { z } from 'zod';
import { ServerTool } from './tool.types';
import { custom } from '../shared/events';
import { CustomEventName, GenerativeUiPayload } from '../shared/types';

const schema = z.object({
  city: z.string().describe('City name, e.g. "Paris"'),
});

const CONDITIONS = ['Sunny', 'Partly cloudy', 'Overcast', 'Light rain', 'Thunderstorm'];

/** Mock weather. Returns JSON for the model and emits a generative-UI card payload. */
export const weatherTool: ServerTool<typeof schema> = {
  name: 'getWeather',
  description: 'Get the current weather for a city. Returns temperature and conditions.',
  schema,
  async execute({ city }, ctx) {
    // Deterministic pseudo-random so the same city is stable within a session.
    const seed = [...city.toLowerCase()].reduce((a, c) => a + c.charCodeAt(0), 0);
    const tempC = 8 + (seed % 22);
    const condition = CONDITIONS[seed % CONDITIONS.length];
    const payload: GenerativeUiPayload = {
      kind: 'weather',
      city,
      tempC,
      condition,
      humidity: 40 + (seed % 50),
      windKph: 5 + (seed % 25),
    };
    ctx.emit(custom(CustomEventName.GenerativeUi, payload));
    return JSON.stringify(payload);
  },
};
