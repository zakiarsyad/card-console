export type NodeId =
  | 'merchant'
  | 'card-network'
  | 'api-gateway'
  | 'payment-api'
  | 'database'
  | 'outbox-worker'
  | 'event-bus'
  | 'ledger'
  | 'risk-engine'
  | 'notification-service'
  | 'webhook-service'
  | 'dlq';

export type StepKind =
  | 'traverse'
  | 'process'
  | 'fanout'
  | 'retry'
  | 'terminate'
  | 'state'
  | 'log'
  | 'dlq'
  | 'webhook';

export type ScenarioGroup =
  | 'happy-path'
  | 'authorization'
  | 'idempotency'
  | 'consumer-failures'
  | 'delivery'
  | 'data-integrity'
  | 'degradation';

export interface LogEntry {
  offsetMs: number;
  node: NodeId;
  message: string;
  level: 'info' | 'warn' | 'error';
}

export interface ScenarioStep {
  kind: StepKind;
  from?: NodeId;
  to?: NodeId | NodeId[];
  delayMs: number;
  logEntry?: Omit<LogEntry, 'offsetMs'>;
  meta?: Record<string, unknown>;
}

export interface ScenarioDefinition {
  id: string;
  name: string;
  group: ScenarioGroup;
  concept: string;
  description: string;
  steps: ScenarioStep[];
}

export interface SimEvent {
  type: 'step:start' | 'step:done' | 'scenario:done' | 'scenario:reset';
  step?: ScenarioStep;
  index?: number;
}

export type NodeState = 'idle' | 'active' | 'done' | 'error' | 'dlq';
export type CBState = 'CLOSED' | 'OPEN' | 'HALF-OPEN';

export type SpeedMultiplier = number;
