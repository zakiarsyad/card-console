import type { ScenarioDefinition } from '../types';

export const slowConsumer: ScenarioDefinition = {
  id: 'slow-consumer',
  name: 'Slow consumer',
  group: 'consumer-failures',
  concept: 'Ack timeout + redelivery',
  description:
    'Ledger takes too long and the ack timeout expires. The Event Bus redelivers to another instance; idempotency prevents double processing.',
  steps: [],
};
