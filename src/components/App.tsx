import { useState } from 'react';
import type { SpeedMultiplier } from '../engine/types';
import { SCENARIOS, getScenario } from '../engine/scenarios';
import { useSimulation } from '../hooks/useSimulation';
import { ScenarioList } from './ScenarioList';
import { SpeedControl } from './SpeedControl';
import { TopologySVG } from './topology/TopologySVG';
import './App.css';

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<SpeedMultiplier>(1);
  const sim = useSimulation(speed);

  const selected = selectedId ? getScenario(selectedId) : undefined;
  const running = sim.status === 'running';

  const handleSelect = (id: string) => {
    if (running) return;
    setSelectedId(id);
    sim.reset();
  };

  const handleRun = () => {
    if (selectedId) sim.run(selectedId);
  };

  return (
    <div className="app">
      <ScenarioList
        scenarios={SCENARIOS}
        selectedId={selectedId}
        running={running}
        onSelect={handleSelect}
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
          <TopologySVG svgRef={sim.svgRef} nodeStates={sim.nodeStates} cbState={sim.cbState} />
        </div>
        <div className="status-panel" />
        <div className="log-strip" role="log" aria-live="polite" />
      </main>
    </div>
  );
}
