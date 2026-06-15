import type { ScenarioDefinition } from '../types';

export const rateLimit: ScenarioDefinition = {
  id: 'rate-limit',
  name: 'Rate limit',
  group: 'degradation',
  concept: 'Ingress protection',
  description:
    'Too many requests hit the API Gateway. The sliding-window limiter returns 429 and the dot stops at the gateway — the downstream pipeline is untouched.',
  steps: [],
};
