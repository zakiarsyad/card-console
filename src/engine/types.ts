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
