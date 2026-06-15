import type { ScenarioDefinition } from '../types';

export const concurrentDuplicates: ScenarioDefinition = {
  id: 'concurrent-duplicates',
  name: 'Concurrent duplicates',
  group: 'idempotency',
  concept: 'DB constraint resolves race atomically',
  description:
    'Two identical requests arrive in the same millisecond. Both hit the UNIQUE constraint; one wins the insert, the other gets the cached response. No in-memory lock needed.',
  steps: [],
};
