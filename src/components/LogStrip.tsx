import { useEffect, useRef } from 'react';
import type { LogEntry, NodeId } from '../engine/types';
import { NODES } from './topology/nodes';
import './LogStrip.css';

const NODE_LABEL = Object.fromEntries(NODES.map((n) => [n.id, n.label])) as Record<NodeId, string>;

interface Props {
  logs: LogEntry[];
}

export function LogStrip({ logs }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [logs.length]);

  return (
    <div className="log-strip" role="log" aria-live="polite" aria-label="Simulation log">
      {logs.length === 0 ? (
        <p className="log-empty">— select a scenario and press Run —</p>
      ) : (
        <ol className="log-list">
          {logs.map((entry, i) => (
            <li key={i} className="log-row" data-level={entry.level}>
              <span className="log-offset">+{entry.offsetMs}ms</span>
              <span className="log-node" style={{ color: `var(--color-${entry.node})` }}>
                {NODE_LABEL[entry.node].toUpperCase()}
              </span>
              <span className="log-msg">{entry.message}</span>
            </li>
          ))}
          <div ref={endRef} />
        </ol>
      )}
    </div>
  );
}
