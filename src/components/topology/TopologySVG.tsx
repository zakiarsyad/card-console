import clsx from 'clsx';
import type { CBState, NodeId, NodeState } from '../../engine/types';
import {
  NODES,
  EDGES,
  NODE_W,
  NODE_H,
  DB_W,
  DB_H,
  VIEWBOX_W,
  VIEWBOX_H,
  type NodeMeta,
} from './nodes';
import './topology.css';

const CB_COLOR: Record<CBState, string> = {
  CLOSED: 'var(--cb-closed)',
  OPEN: 'var(--cb-open)',
  'HALF-OPEN': 'var(--cb-half-open)',
};

interface Props {
  svgRef?: React.Ref<SVGSVGElement>;
  nodeStates?: Record<NodeId, NodeState>;
  cbState?: CBState;
}

function nodeFill(n: NodeMeta): string {
  return n.tinted ? `var(--bg-${n.id})` : 'var(--bg-surface)';
}

function strokeWidth(n: NodeMeta): number {
  if (n.tier === 'secondary') return 1.2;
  return 1.5;
}

function Node({ n, state }: { n: NodeMeta; state: NodeState }) {
  const x = n.cx - NODE_W / 2;
  const y = n.cy - NODE_H / 2;
  const accent = `var(--color-${n.id})`;
  return (
    <g className={clsx('node', `state-${state}`)} data-node={n.id}>
      <title>{`${n.label} — ${n.sublabel}`}</title>
      <rect
        className="node-box"
        x={x}
        y={y}
        width={NODE_W}
        height={NODE_H}
        rx={5}
        fill={nodeFill(n)}
        stroke={accent}
        strokeWidth={strokeWidth(n)}
      />
      <text className="node-label" x={n.cx} y={n.cy - 1} fill={accent}>
        {n.label}
      </text>
      <text className="node-sublabel" x={n.cx} y={n.cy + 12} fill={accent}>
        {n.sublabel}
      </text>
      {n.hasDb ? <DbBadge cx={n.cx} cy={n.cy} /> : null}
    </g>
  );
}

function DbBadge({ cx, cy }: { cx: number; cy: number }) {
  const x = cx + NODE_W / 2 - DB_W - 2;
  const y = cy + NODE_H / 2 + 3;
  return (
    <g className="db-badge" aria-hidden="true">
      <rect
        x={x}
        y={y}
        width={DB_W}
        height={DB_H}
        rx={3}
        fill="var(--bg-surface-2)"
        stroke="var(--color-database)"
        strokeWidth={1}
      />
      <text className="db-label" x={x + DB_W / 2} y={y + DB_H / 2 + 3} fill="var(--color-database)">
        db
      </text>
    </g>
  );
}

function CbBadge({ cbState }: { cbState: CBState }) {
  const webhook = NODES.find((n) => n.id === 'webhook-service')!;
  const w = 78;
  const h = 16;
  const x = webhook.cx - w / 2;
  const y = webhook.cy - NODE_H / 2 - h - 6;
  const color = CB_COLOR[cbState];
  return (
    <g className="cb-badge" data-cb={cbState}>
      <rect x={x} y={y} width={w} height={h} rx={3} fill="var(--bg-surface)" stroke={color} strokeWidth={1} />
      <text className="cb-label" x={webhook.cx} y={y + h / 2 + 3} fill={color}>
        {cbState}
      </text>
    </g>
  );
}

function RetryArc() {
  const webhook = NODES.find((n) => n.id === 'webhook-service')!;
  const ex = webhook.cx + NODE_W / 2;
  const ay = webhook.cy - 10;
  const by = webhook.cy + 10;
  const d = `M ${ex} ${ay} C ${ex + 40} ${ay - 6}, ${ex + 40} ${by + 6}, ${ex} ${by}`;
  return <path className="retry-arc" d={d} fill="none" stroke="var(--color-webhook-service)" />;
}

export function TopologySVG({ svgRef, nodeStates, cbState = 'CLOSED' }: Props) {
  const stateOf = (id: NodeId): NodeState => nodeStates?.[id] ?? 'idle';
  return (
    <svg
      ref={svgRef}
      className="topology"
      viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Payment processor pipeline topology"
    >
      <defs>
        <marker
          id="arrowhead"
          markerWidth="7"
          markerHeight="7"
          refX="5.5"
          refY="3"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path d="M 0 0 L 6 3 L 0 6 z" fill="context-stroke" />
        </marker>
      </defs>

      <g className="edges">
        {EDGES.map((e) => (
          <path
            key={e.id}
            id={e.id}
            className={e.dashed ? 'edge edge-dashed' : 'edge'}
            d={e.d}
            fill="none"
            stroke={e.stroke}
            markerEnd="url(#arrowhead)"
          />
        ))}
      </g>

      <RetryArc />

      <g className="nodes">
        {NODES.map((n) => (
          <Node key={n.id} n={n} state={stateOf(n.id)} />
        ))}
      </g>

      <CbBadge cbState={cbState} />
    </svg>
  );
}
