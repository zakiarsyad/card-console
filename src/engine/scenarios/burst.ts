import type { ScenarioDefinition } from '../types';

export const burst: ScenarioDefinition = {
  id: 'burst',
  name: 'Burst × 10',
  group: 'happy-path',
  concept: 'Partitioning guarantees ordering per entity',
  description:
    'Ten payments fire at once. Each is routed to its own partition by payment ID — same-payment events stay ordered, different payments run in parallel.',
  steps: [],
};
