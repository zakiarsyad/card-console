import type { ScenarioDefinition } from '../types';

export const duplicateSequential: ScenarioDefinition = {
  id: 'duplicate-sequential',
  name: 'Duplicate submission (sequential)',
  group: 'idempotency',
  concept: 'Idempotency key dedup',
  description:
    'Customer double-clicks Pay. The second request finds the existing idempotency key and returns the cached 200 without re-processing. The dot stops at Payment API.',
  steps: [],
};
