import type { ScenarioDefinition } from '../types';

export const paymentSuccess: ScenarioDefinition = {
  id: 'payment-success',
  name: 'Payment succeeds',
  group: 'happy-path',
  concept: 'Full distributed fan-out',
  description:
    'A dot travels the entire pipeline. All four consumers complete. Merchant receives the success webhook. DLQ stays empty.',
  steps: [],
};
