import type { ScenarioDefinition } from '../types';

export const webhookRetryBackoff: ScenarioDefinition = {
  id: 'webhook-retry-backoff',
  name: 'Webhook retry + backoff',
  group: 'delivery',
  concept: 'Exponential backoff with jitter',
  description:
    'Merchant endpoint returns 503. Webhook Service retries with exponential backoff — 1s → 5s → 15s, each with ±20% jitter. Succeeds on attempt 3.',
  steps: [],
};
