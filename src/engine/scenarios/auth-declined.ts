import type { ScenarioDefinition } from '../types';

export const authDeclined: ScenarioDefinition = {
  id: 'auth-declined',
  name: 'Auth declined',
  group: 'authorization',
  concept: 'Graceful termination on external failure',
  description:
    'The dot reaches Card Network and stops. No fan-out, no ledger posting. Merchant receives payment.declined — a clean failure at the boundary.',
  steps: [],
};
