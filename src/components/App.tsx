import { useState } from 'react';
import type { SpeedMultiplier } from '../engine/types';
import { SCENARIOS, getScenario } from '../engine/scenarios';
import { ScenarioList } from './ScenarioList';
import { SpeedControl } from './SpeedControl';
import { TopologySVG } from './topology/TopologySVG';
import './App.css';

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<SpeedMultiplier>(1);
  const [running] = useState(false);

  const selected = selectedId ? getScenario(selectedId) : undefined;

  const handleRun = () => {
    // Wired to the simulation engine in M4.
  };

  return (
    <div className="app">
      <ScenarioList
        scenarios={SCENARIOS}
        selectedId={selectedId}
        running={running}
        onSelect={setSelectedId}
        onRun={handleRun}
      />
      <main className="pipeline-col">
        <header className="topbar">
          <div className="topbar-title">
            {selected ? (
              <>
                <span className="topbar-name">{selected.name}</span>
                <span className="topbar-concept">{selected.concept}</span>
              </>
            ) : (
              <span className="topbar-name topbar-name-dim">— no scenario selected —</span>
            )}
          </div>
          <SpeedControl speed={speed} onChange={setSpeed} />
        </header>
        <div className="pipeline-stage">
          <TopologySVG />
        </div>
        <div className="status-panel" />
        <div className="log-strip" role="log" aria-live="polite" />
      </main>
    </div>
  );
}
