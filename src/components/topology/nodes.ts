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
  { id: 'merchant', label: 'Merchant', sublabel: 'external', cx: 100, cy: 62, tier: 'primary' },
  { id: 'api-gateway', label: 'API Gateway', sublabel: 'rate limit · HMAC', cx: 310, cy: 62, tier: 'primary' },
  { id: 'payment-api', label: 'Payment API', sublabel: 'idempotency · outbox', cx: 530, cy: 62, tier: 'primary', tinted: true, hasDb: true },
  { id: 'card-network', label: 'Card Network', sublabel: 'Visa / MC', cx: 850, cy: 62, tier: 'primary' },
  { id: 'database', label: 'Database', sublabel: 'Postgres', cx: 410, cy: 196, tier: 'secondary' },
  { id: 'outbox-worker', label: 'Outbox Worker', sublabel: 'SKIP LOCKED', cx: 640, cy: 196, tier: 'secondary' },
  { id: 'event-bus', label: 'Event Bus', sublabel: 'NATS JetStream', cx: 640, cy: 322, tier: 'secondary' },
  { id: 'ledger', label: 'Ledger', sublabel: 'double-entry', cx: 150, cy: 454, tier: 'primary', tinted: true, hasDb: true },
  { id: 'risk-engine', label: 'Risk Engine', sublabel: 'fraud scoring', cx: 390, cy: 454, tier: 'primary', tinted: true, hasDb: true },
  { id: 'notification-service', label: 'Notification', sublabel: 'email / SMS', cx: 640, cy: 454, tier: 'primary', tinted: true, hasDb: true },
  { id: 'webhook-service', label: 'Webhook Service', sublabel: 'HMAC · retry · CB', cx: 884, cy: 454, tier: 'primary', tinted: true },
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

const n1 = (v: number) => Math.round(v * 10) / 10;

function roundedPath(pointsRaw: Point[], radius = 12): string {
  const points = pointsRaw.filter(
    (p, i) => i === 0 || p.x !== pointsRaw[i - 1].x || p.y !== pointsRaw[i - 1].y,
  );
  if (points.length < 2) return '';

  let d = `M ${n1(points[0].x)} ${n1(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    const inLen = Math.hypot(b.x - a.x, b.y - a.y);
    const outLen = Math.hypot(c.x - b.x, c.y - b.y);
    const r = Math.min(radius, inLen / 2, outLen / 2);
    const inX = b.x - ((b.x - a.x) / inLen) * r;
    const inY = b.y - ((b.y - a.y) / inLen) * r;
    const outX = b.x + ((c.x - b.x) / outLen) * r;
    const outY = b.y + ((c.y - b.y) / outLen) * r;
    d += ` L ${n1(inX)} ${n1(inY)} Q ${n1(b.x)} ${n1(b.y)} ${n1(outX)} ${n1(outY)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${n1(last.x)} ${n1(last.y)}`;
  return d;
}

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
  points: Point[],
  opts: { dashed?: boolean; stroke?: string } = {},
): Edge {
  return {
    id: `path-${from}-${to}`,
    from,
    to,
    d: roundedPath(points),
    dashed: opts.dashed ?? false,
    stroke: opts.stroke ?? `var(--color-${from})`,
  };
}

const FANOUT_BUS_Y = 398;
const DLQ_BUS_Y = 546;
const DROP_Y = 132;
const RETURN_X = 988;
const RETURN_Y = 26;

const fanoutPoints = (to: NodeId): Point[] => [
  bottom('event-bus'),
  { x: node('event-bus').cx, y: FANOUT_BUS_Y },
  { x: node(to).cx, y: FANOUT_BUS_Y },
  top(to),
];

const deadPoints = (from: NodeId): Point[] => [
  bottom(from),
  { x: node(from).cx, y: DLQ_BUS_Y },
  { x: node('dlq').cx, y: DLQ_BUS_Y },
  top('dlq'),
];

export const EDGES: Edge[] = [
  edge('merchant', 'api-gateway', [right('merchant'), left('api-gateway')]),
  edge('api-gateway', 'payment-api', [right('api-gateway'), left('payment-api')]),
  edge('payment-api', 'card-network', [right('payment-api'), left('card-network')]),
  edge('payment-api', 'database', [
    { x: 510, y: bottom('payment-api').y },
    { x: 510, y: DROP_Y },
    { x: node('database').cx, y: DROP_Y },
    top('database'),
  ]),
  edge('payment-api', 'outbox-worker', [
    { x: 552, y: bottom('payment-api').y },
    { x: 552, y: DROP_Y },
    { x: node('outbox-worker').cx, y: DROP_Y },
    top('outbox-worker'),
  ]),
  edge('outbox-worker', 'event-bus', [bottom('outbox-worker'), top('event-bus')]),
  edge('event-bus', 'ledger', fanoutPoints('ledger')),
  edge('event-bus', 'risk-engine', fanoutPoints('risk-engine')),
  edge('event-bus', 'notification-service', fanoutPoints('notification-service')),
  edge('event-bus', 'webhook-service', fanoutPoints('webhook-service')),
  edge('webhook-service', 'merchant', [
    right('webhook-service'),
    { x: RETURN_X, y: node('webhook-service').cy },
    { x: RETURN_X, y: RETURN_Y },
    { x: node('merchant').cx, y: RETURN_Y },
    top('merchant'),
  ], { stroke: 'var(--color-webhook-service)' }),
  edge('webhook-service', 'dlq', deadPoints('webhook-service'), { dashed: true, stroke: 'var(--color-dlq)' }),
  edge('risk-engine', 'dlq', deadPoints('risk-engine'), { dashed: true, stroke: 'var(--color-dlq)' }),
  edge('notification-service', 'dlq', deadPoints('notification-service'), { dashed: true, stroke: 'var(--color-dlq)' }),
];
