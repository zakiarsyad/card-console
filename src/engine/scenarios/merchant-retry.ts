import type { ScenarioDefinition } from '../types';

export const merchantRetry: ScenarioDefinition = {
  id: 'merchant-retry',
  name: 'Merchant retry after timeout',
  group: 'idempotency',
  concept: 'Idempotency makes retries safe',
  description:
    "The merchant's first request timed out on their end but succeeded on ours. They retry with the same idempotency key — we return the cached 200. No double charge.",
  steps: [],
};
