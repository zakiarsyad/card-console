import type { ScenarioDefinition } from '../types';
import { paymentSuccess } from './payment-success';
import { burst } from './burst';
import { authApprovedCapture } from './auth-approved-capture';
import { authDeclined } from './auth-declined';
import { cardNetworkTimeout } from './card-network-timeout';
import { duplicateSequential } from './duplicate-sequential';
import { concurrentDuplicates } from './concurrent-duplicates';
import { merchantRetry } from './merchant-retry';
import { partialFailure } from './partial-failure';
import { consumerRedelivery } from './consumer-redelivery';
import { poisonMessage } from './poison-message';
import { slowConsumer } from './slow-consumer';
import { webhookRetryBackoff } from './webhook-retry-backoff';
import { maxRetriesDlq } from './max-retries-dlq';
import { circuitBreaker } from './circuit-breaker';
import { dlqReplay } from './dlq-replay';
import { reconciliationDrift } from './reconciliation-drift';
import { outboxGap } from './outbox-gap';
import { nonCriticalConsumerDown } from './non-critical-consumer-down';
import { rateLimit } from './rate-limit';
import { backpressure } from './backpressure';

export const SCENARIOS: ScenarioDefinition[] = [
  paymentSuccess,
  burst,
  authApprovedCapture,
  authDeclined,
  cardNetworkTimeout,
  duplicateSequential,
  concurrentDuplicates,
  merchantRetry,
  partialFailure,
  consumerRedelivery,
  poisonMessage,
  slowConsumer,
  webhookRetryBackoff,
  maxRetriesDlq,
  circuitBreaker,
  dlqReplay,
  reconciliationDrift,
  outboxGap,
  nonCriticalConsumerDown,
  rateLimit,
  backpressure,
];

export function getScenario(id: string): ScenarioDefinition | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
