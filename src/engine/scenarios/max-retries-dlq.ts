import type { ScenarioDefinition } from '../types';

export const maxRetriesDlq: ScenarioDefinition = {
  id: 'max-retries-dlq',
  name: 'Max retries → DLQ',
  group: 'delivery',
  concept: 'Dead-letter queue — nothing silently lost',
  description:
    'All five webhook attempts fail. The event is written to the DLQ with full context, the DLQ count increments, and a Replay button appears.',
  steps: [],
};
