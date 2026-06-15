import type { ScenarioDefinition } from '../types';

export const authDeclined: ScenarioDefinition = {
  id: 'auth-declined',
  name: 'Auth declined',
  group: 'authorization',
  concept: 'Graceful termination on external failure',
  description:
    'The dot reaches Card Network and stops. No fan-out, no ledger posting. Merchant receives payment.declined — a clean failure at the boundary.',
  steps: [
    { kind: 'traverse', from: 'merchant', to: 'api-gateway', delayMs: 220,
      logEntry: { node: 'merchant', message: 'POST /v1/payments · idem pay_syn_03', level: 'info' } },
    { kind: 'traverse', from: 'api-gateway', to: 'payment-api', delayMs: 200,
      logEntry: { node: 'api-gateway', message: 'rate limit OK · HMAC verified', level: 'info' } },
    { kind: 'traverse', from: 'payment-api', to: 'card-network', delayMs: 300,
      logEntry: { node: 'payment-api', message: 'forwarding auth request to Card Network', level: 'info' } },
    { kind: 'process', from: 'card-network', delayMs: 420,
      logEntry: { node: 'card-network', message: 'declined · code=51 insufficient_funds', level: 'warn' } },
    { kind: 'terminate', from: 'card-network', delayMs: 200,
      logEntry: { node: 'payment-api', message: 'Card Network returned decline — no event published to bus · payment.declined → merchant', level: 'error' } },
  ],
};
