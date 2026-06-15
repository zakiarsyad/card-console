import type { ScenarioDefinition } from '../types';

export const partialFailure: ScenarioDefinition = {
  id: 'partial-failure',
  name: 'Partial consumer failure',
  group: 'consumer-failures',
  concept: 'Consumer isolation',
  description:
    'Risk Engine throws, retries, and lands in the DLQ. Ledger, Notification, and Webhook Service complete normally — consumers are isolated from each other.',
  steps: [],
};
