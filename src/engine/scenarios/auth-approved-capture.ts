import type { ScenarioDefinition } from '../types';

export const authApprovedCapture: ScenarioDefinition = {
  id: 'auth-approved-capture',
  name: 'Auth approved → capture',
  group: 'authorization',
  concept: 'Two-phase commit with external party',
  description:
    'Card Network authorises, then the flow continues to capture. Merchant receives payment.authorised then payment.captured — showing the async gap between them.',
  steps: [],
};
