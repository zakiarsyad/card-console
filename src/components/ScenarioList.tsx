import clsx from 'clsx';
import type { ScenarioDefinition, ScenarioGroup } from '../engine/types';
import './ScenarioList.css';

const GROUP_ORDER: ScenarioGroup[] = [
  'happy-path',
  'authorization',
  'idempotency',
  'consumer-failures',
  'delivery',
  'data-integrity',
  'degradation',
];

const GROUP_LABELS: Record<ScenarioGroup, string> = {
  'happy-path': 'Happy path',
  authorization: 'Authorization',
  idempotency: 'Idempotency',
  'consumer-failures': 'Consumer failures',
  delivery: 'Delivery',
  'data-integrity': 'Data integrity',
  degradation: 'Graceful degradation',
};

interface Props {
  scenarios: ScenarioDefinition[];
  selectedId: string | null;
  running: boolean;
  onSelect: (id: string) => void;
  onRun: () => void;
}

export function ScenarioList({ scenarios, selectedId, running, onSelect, onRun }: Props) {
  const selected = scenarios.find((s) => s.id === selectedId);

  return (
    <aside className="scenario-col" aria-label="Scenarios">
      <header className="brand">
        <span className="brand-name">console</span>
        <span className="brand-sub">payment processor internals</span>
      </header>

      <nav className="scenario-groups">
        {GROUP_ORDER.map((group) => {
          const items = scenarios.filter((s) => s.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group} className="scenario-group">
              <h2 className="group-label">{GROUP_LABELS[group]}</h2>
              {items.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={clsx('scenario-item', selectedId === s.id && 'is-selected')}
                  aria-pressed={selectedId === s.id}
                  onClick={() => onSelect(s.id)}
                >
                  {s.name}
                </button>
              ))}
            </section>
          );
        })}
      </nav>

      <footer className="scenario-footer">
        {selected ? (
          <div className="scenario-detail">
            <div className="detail-concept">{selected.concept}</div>
            <p className="detail-desc">{selected.description}</p>
          </div>
        ) : (
          <p className="detail-empty">Select a scenario to see the engineering concept it demonstrates.</p>
        )}
        <button
          type="button"
          className="run-btn"
          disabled={!selected || running}
          onClick={onRun}
        >
          {running ? 'Running…' : 'Run'}
        </button>
      </footer>
    </aside>
  );
}
