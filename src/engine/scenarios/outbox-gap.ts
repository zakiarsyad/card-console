import type { ScenarioDefinition } from '../types';

export const outboxGap: ScenarioDefinition = {
  id: 'outbox-gap',
  name: 'Outbox gap',
  group: 'data-integrity',
  concept: 'Transactional outbox recovery',
  description:
    'Payment API writes the outbox row, then the Outbox Worker crashes before publishing. On restart it picks up the undispatched row and publishes late but correctly. Nothing lost.',
  steps: [],
};
