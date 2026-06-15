import type { ScenarioDefinition } from '../types';

export const circuitBreaker: ScenarioDefinition = {
  id: 'circuit-breaker',
  name: 'Circuit breaker',
  group: 'delivery',
  concept: 'CLOSED → OPEN → HALF-OPEN → recovery',
  description:
    'Three failures trip the breaker OPEN — requests fast-fail. After a timeout it goes HALF-OPEN, sends one probe, succeeds, and closes again.',
  steps: [],
};
