import type { ScenarioDefinition } from '../types';

export const consumerRedelivery: ScenarioDefinition = {
  id: 'consumer-redelivery',
  name: 'Consumer redelivery',
  group: 'consumer-failures',
  concept: 'At-least-once delivery + idempotency',
  description:
    'Ledger writes to the DB then crashes before acking. The Event Bus redelivers; idempotency (ON CONFLICT DO NOTHING) absorbs the duplicate. No double posting.',
  steps: [],
};
