import type { ScenarioDefinition } from '../types';

export const poisonMessage: ScenarioDefinition = {
  id: 'poison-message',
  name: 'Poison message',
  group: 'consumer-failures',
  concept: 'Graceful skip, no stream stall',
  description:
    "A malformed payload can't be parsed. The consumer calls msg.term() — dropped without retry or DLQ. The next message processes normally; the stream never stalls.",
  steps: [],
};
