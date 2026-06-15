import type { ScenarioDefinition } from '../types';

export const dlqReplay: ScenarioDefinition = {
  id: 'dlq-replay',
  name: 'DLQ replay',
  group: 'delivery',
  concept: 'Idempotent reprocessing',
  description:
    'A DLQ event is replayed back into the pipeline at the Outbox Worker. Consumers reprocess; the ledger finds existing entries (ON CONFLICT DO NOTHING). The same correlation ID proves it is the same event.',
  steps: [],
};
