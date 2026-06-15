import { TopologySVG } from './topology/TopologySVG';
import './App.css';

export function App() {
  return (
    <div className="app">
      <aside className="scenario-col" aria-label="Scenarios" />
      <main className="pipeline-col">
        <header className="topbar" />
        <div className="pipeline-stage">
          <TopologySVG />
        </div>
        <div className="status-panel" />
        <div className="log-strip" role="log" aria-live="polite" />
      </main>
    </div>
  );
}
