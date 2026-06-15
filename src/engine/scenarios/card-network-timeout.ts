import type { ScenarioDefinition } from '../types';

export const cardNetworkTimeout: ScenarioDefinition = {
  id: 'card-network-timeout',
  name: 'Card Network timeout',
  group: 'authorization',
  concept: 'Timeout + fail-fast on external calls',
  description:
    'Card Network never responds. Core Payment cuts off at 5s and returns a decline. The log shows the timeout countdown.',
  steps: [
    { kind: 'traverse', from: 'merchant', to: 'api-gateway', delayMs: 220,
      logEntry: { node: 'merchant', message: 'POST /v1/payments · idem pay_syn_04', level: 'info' } },
    { kind: 'traverse', from: 'api-gateway', to: 'payment-api', delayMs: 200,
      logEntry: { node: 'api-gateway', message: 'rate limit OK · HMAC verified', level: 'info' } },
    { kind: 'traverse', from: 'payment-api', to: 'card-network', delayMs: 300,
      logEntry: { node: 'payment-api', message: 'forwarding auth request · timeout budget 5s', level: 'info' } },
    { kind: 'process', from: 'card-network', delayMs: 1000,
      logEntry: { node: 'card-network', message: 'awaiting response… 1s', level: 'warn' } },
    { kind: 'process', from: 'card-network', delayMs: 2000,
      logEntry: { node: 'card-network', message: 'awaiting response… 3s', level: 'warn' } },
    { kind: 'process', from: 'card-network', delayMs: 2000,
      logEntry: { node: 'card-network', message: 'awaiting response… 5s', level: 'warn' } },
    { kind: 'terminate', from: 'card-network', delayMs: 200,
      logEntry: { node: 'payment-api', message: 'timeout at 5s — fail-fast · payment.declined → merchant · no bus event', level: 'error' } },
  ],
};
