import type { ScenarioDefinition } from '../types';

export const nonCriticalConsumerDown: ScenarioDefinition = {
  id: 'non-critical-consumer-down',
  name: 'Non-critical consumer down',
  group: 'degradation',
  concept: 'Optional vs critical consumers',
  description:
    'Notification Service is fully down and its events DLQ. Ledger, Risk Engine, and Webhook Service complete; the payment still succeeds.',
  steps: [],
};
