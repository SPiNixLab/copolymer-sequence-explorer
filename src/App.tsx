import { ENGINE_VERSION } from './engine';

export function App() {
  return (
    <main className="shell">
      <h1>Copolymer Sequence Explorer</h1>
      <p>
        Interactive binary copolymerization sequence-distribution visualizer.
      </p>
      <p className="status">
        Phase 1 foundation ready (engine scaffold v{ENGINE_VERSION}).
      </p>
    </main>
  );
}

export default App;
