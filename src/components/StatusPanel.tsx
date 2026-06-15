import type { CBState, NodeId, NodeState } from '../engine/types';
import { NODES } from './topology/nodes';
import './StatusPanel.css';

const NODE_LABEL = Object.fromEntries(NODES.map((n) => [n.id, n.label])) as Record<NodeId, string>;
const CONSUMERS: NodeId[] = ['ledger', 'risk-engine', 'notification-service', 'webhook-service'];

interface Props {
  nodeStates: Record<NodeId, NodeState>;
  cbState: CBState;
  dlqCount: number;
  queueDepth: number;
  running: boolean;
  onReplay: () => void;
}

export function StatusPanel({ nodeStates, cbState, dlqCount, queueDepth, running, onReplay }: Props) {
  return (
    <div className="status-panel">
      <div className="status-group">
        <span className="status-title">consumers</span>
        {CONSUMERS.map((id) => (
          <span key={id} className="status-badge" data-state={nodeStates[id]}>
            <span className="status-dot" />
            {NODE_LABEL[id]}
          </span>
        ))}
      </div>

      <div className="status-group">
        <span className="status-title">circuit breaker</span>
        <span className="cb-pill" data-cb={cbState}>
          {cbState}
        </span>
      </div>

      <div className="status-group">
        <span className="status-title">queue depth</span>
        <span className="status-metric">{queueDepth}</span>
      </div>

      <div className="status-group">
        <span className="status-title">DLQ</span>
        <span className="status-metric" data-alert={dlqCount > 0}>
          {dlqCount}
        </span>
        {dlqCount > 0 ? (
          <button type="button" className="replay-btn" onClick={onReplay} disabled={running}>
            Replay
          </button>
        ) : null}
      </div>
    </div>
  );
}
