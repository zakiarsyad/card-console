import type { ScenarioDefinition } from '../types';

export const dlqReplay: ScenarioDefinition = {
  id: 'dlq-replay',
  name: 'DLQ replay',
  group: 'delivery',
  concept: 'Idempotent reprocessing',
  description:
    'A DLQ event is replayed back into the pipeline at the Outbox Worker. Consumers reprocess; the ledger finds existing entries (ON CONFLICT DO NOTHING). The same correlation ID proves it is the same event.',
  steps: [
    { kind: 'log', from: 'dlq', delayMs: 200,
      logEntry: { node: 'dlq', message: 'Replay triggered · payments.events.pay_syn_08 · corr_8f3a', level: 'info' } },
    { kind: 'traverse', from: 'outbox-worker', to: 'event-bus', delayMs: 240,
      logEntry: { node: 'outbox-worker', message: 're-publish from DLQ at Outbox Worker · corr_8f3a (same correlation ID)', level: 'info' } },
    { kind: 'fanout', from: 'event-bus', to: ['ledger', 'risk-engine', 'notification-service', 'webhook-service'], delayMs: 240 },
    { kind: 'process', from: 'ledger', delayMs: 120,
      logEntry: { node: 'ledger', message: 'entries exist — ON CONFLICT DO NOTHING · ledger unchanged', level: 'info' } },
    { kind: 'process', from: 'risk-engine', delayMs: 100,
      logEntry: { node: 'risk-engine', message: 're-scored · PASS', level: 'info' } },
    { kind: 'process', from: 'notification-service', delayMs: 100,
      logEntry: { node: 'notification-service', message: 'email already sent — skipped (idempotent)', level: 'info' } },
    { kind: 'process', from: 'webhook-service', delayMs: 130,
      logEntry: { node: 'webhook-service', message: '200 OK · corr_8f3a', level: 'info' } },
    { kind: 'webhook', from: 'webhook-service', to: 'merchant', delayMs: 200, meta: { event: 'payment.succeeded' },
      logEntry: { node: 'webhook-service', message: 'payment.succeeded delivered', level: 'info' } },
    { kind: 'state', from: 'dlq', delayMs: 150, meta: { dlqCount: 0 },
      logEntry: { node: 'dlq', message: 'DLQ drained · 0 events remaining', level: 'info' } },
  ],
};
