import type { NodeId } from '../../engine/types';

export const VIEWBOX_W = 1040;
export const VIEWBOX_H = 640;
export const NODE_W = 132;
export const NODE_H = 46;
export const DB_W = 30;
export const DB_H = 18;

export interface NodeMeta {
  id: NodeId;
  label: string;
  sublabel: string;
  cx: number;
  cy: number;
  tier: 'primary' | 'secondary' | 'deadend';
  tinted?: boolean;
  hasDb?: boolean;
}

export const NODES: NodeMeta[] = [
  { id: 'merchant', label: 'Merchant', sublabel: 'external', cx: 92, cy: 60, tier: 'primary' },
  { id: 'api-gateway', label: 'API Gateway', sublabel: 'rate limit · HMAC', cx: 300, cy: 60, tier: 'primary' },
  { id: 'payment-api', label: 'Payment API', sublabel: 'idempotency · outbox', cx: 520, cy: 60, tier: 'primary', tinted: true, hasDb: true },
  { id: 'card-network', label: 'Card Network', sublabel: 'Visa / MC', cx: 824, cy: 60, tier: 'primary' },
  { id: 'database', label: 'Database', sublabel: 'Postgres', cx: 400, cy: 192, tier: 'secondary' },
  { id: 'outbox-worker', label: 'Outbox Worker', sublabel: 'SKIP LOCKED', cx: 600, cy: 192, tier: 'secondary' },
  { id: 'event-bus', label: 'Event Bus', sublabel: 'NATS JetStream', cx: 600, cy: 322, tier: 'secondary' },
  { id: 'ledger', label: 'Ledger', sublabel: 'double-entry', cx: 152, cy: 452, tier: 'primary', tinted: true, hasDb: true },
  { id: 'risk-engine', label: 'Risk Engine', sublabel: 'fraud scoring', cx: 392, cy: 452, tier: 'primary', tinted: true, hasDb: true },
  { id: 'notification-service', label: 'Notification', sublabel: 'email / SMS', cx: 632, cy: 452, tier: 'primary', tinted: true, hasDb: true },
  { id: 'webhook-service', label: 'Webhook Service', sublabel: 'HMAC · retry · CB', cx: 884, cy: 452, tier: 'primary', tinted: true },
  { id: 'dlq', label: 'DLQ', sublabel: 'dead-letter', cx: 500, cy: 592, tier: 'deadend' },
];

const byId = new Map(NODES.map((n) => [n.id, n]));

function node(id: NodeId): NodeMeta {
  const n = byId.get(id);
  if (!n) throw new Error(`unknown node: ${id}`);
  return n;
}

interface Point {
  x: number;
  y: number;
}

const right = (id: NodeId): Point => ({ x: node(id).cx + NODE_W / 2, y: node(id).cy });
const left = (id: NodeId): Point => ({ x: node(id).cx - NODE_W / 2, y: node(id).cy });
const top = (id: NodeId): Point => ({ x: node(id).cx, y: node(id).cy - NODE_H / 2 });
const bottom = (id: NodeId): Point => ({ x: node(id).cx, y: node(id).cy + NODE_H / 2 });

const line = (a: Point, b: Point) => `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
const curve = (a: Point, b: Point, c1: Point, c2: Point) =>
  `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`;

const fanout = (to: NodeId) => {
  const a = bottom('event-bus');
  const b = top(to);
  return curve(a, b, { x: a.x, y: a.y + 52 }, { x: b.x, y: b.y - 52 });
};

const dead = (from: NodeId, target: Point) => {
  const a = bottom(from);
  return curve(a, target, { x: a.x, y: a.y + 52 }, { x: target.x, y: target.y - 44 });
};

export interface Edge {
  id: string;
  from: NodeId;
  to: NodeId;
  d: string;
  dashed: boolean;
  stroke: string;
}

function edge(
  from: NodeId,
  to: NodeId,
  d: string,
  opts: { dashed?: boolean; stroke?: string } = {},
): Edge {
  return {
    id: `path-${from}-${to}`,
    from,
    to,
    d,
    dashed: opts.dashed ?? false,
    stroke: opts.stroke ?? `var(--color-${from})`,
  };
}

export const EDGES: Edge[] = [
  edge('merchant', 'api-gateway', line(right('merchant'), left('api-gateway'))),
  edge('api-gateway', 'payment-api', line(right('api-gateway'), left('payment-api'))),
  edge('payment-api', 'card-network', line(right('payment-api'), left('card-network'))),
  edge(
    'payment-api',
    'database',
    curve(bottom('payment-api'), top('database'), { x: 520, y: 130 }, { x: 400, y: 130 }),
  ),
  edge(
    'payment-api',
    'outbox-worker',
    curve(bottom('payment-api'), top('outbox-worker'), { x: 520, y: 130 }, { x: 600, y: 130 }),
  ),
  edge('outbox-worker', 'event-bus', line(bottom('outbox-worker'), top('event-bus'))),
  edge('event-bus', 'ledger', fanout('ledger')),
  edge('event-bus', 'risk-engine', fanout('risk-engine')),
  edge('event-bus', 'notification-service', fanout('notification-service')),
  edge('event-bus', 'webhook-service', fanout('webhook-service')),
  edge(
    'webhook-service',
    'merchant',
    curve(top('webhook-service'), top('merchant'), { x: 968, y: 168 }, { x: 236, y: 2 }),
    { stroke: 'var(--color-webhook-service)' },
  ),
  edge('webhook-service', 'dlq', dead('webhook-service', { x: 528, y: top('dlq').y }), {
    dashed: true,
    stroke: 'var(--color-dlq)',
  }),
  edge('risk-engine', 'dlq', dead('risk-engine', { x: 474, y: top('dlq').y }), {
    dashed: true,
    stroke: 'var(--color-dlq)',
  }),
  edge('notification-service', 'dlq', dead('notification-service', { x: 500, y: top('dlq').y }), {
    dashed: true,
    stroke: 'var(--color-dlq)',
  }),
];
