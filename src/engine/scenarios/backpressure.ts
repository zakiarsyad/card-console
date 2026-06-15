import type { ScenarioDefinition } from '../types';

export const backpressure: ScenarioDefinition = {
  id: 'backpressure',
  name: 'Backpressure',
  group: 'degradation',
  concept: 'Consumer lag under load',
  description:
    'A burst of 20 payments outpaces the consumers. Queue depth grows visibly, then drains as they catch up. No DLQ.',
  steps: [],
};
