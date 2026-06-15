import type { ScenarioDefinition } from '../types';

export const cardNetworkTimeout: ScenarioDefinition = {
  id: 'card-network-timeout',
  name: 'Card Network timeout',
  group: 'authorization',
  concept: 'Timeout + fail-fast on external calls',
  description:
    'Card Network never responds. Payment API cuts off at 5s and returns a decline. The log shows the timeout countdown.',
  steps: [],
};
