import type { ScenarioDefinition, SimEvent, SpeedMultiplier } from './types';

function scaledDelay(delayMs: number, speed: SpeedMultiplier): number {
  return speed === Infinity ? 0 : delayMs / speed;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0 || signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const id = setTimeout(finish, ms);
    const onAbort = () => finish();
    function finish() {
      clearTimeout(id);
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }
    signal?.addEventListener('abort', onAbort);
  });
}

export interface RunOptions {
  signal?: AbortSignal;
  resolveDelayMs?: (step: ScenarioDefinition['steps'][number], index: number) => number;
}

export async function runScenario(
  def: ScenarioDefinition,
  emit: (event: SimEvent) => void,
  speed: SpeedMultiplier,
  options: AbortSignal | RunOptions = {},
): Promise<void> {
  const opts: RunOptions = options instanceof AbortSignal ? { signal: options } : options;
  const { signal, resolveDelayMs } = opts;

  for (let index = 0; index < def.steps.length; index++) {
    if (signal?.aborted) return;
    const step = def.steps[index];
    emit({ type: 'step:start', step, index });

    const baseMs = resolveDelayMs ? resolveDelayMs(step, index) : step.delayMs;
    const ms = scaledDelay(baseMs, speed);
    if (step.kind === 'fanout' && Array.isArray(step.to)) {
      await Promise.all(step.to.map(() => wait(ms, signal)));
    } else {
      await wait(ms, signal);
    }

    if (signal?.aborted) return;
    emit({ type: 'step:done', step, index });
  }
  emit({ type: 'scenario:done' });
}

export function cumulativeOffsets(def: ScenarioDefinition): number[] {
  const offsets: number[] = [];
  let elapsed = 0;
  for (const step of def.steps) {
    offsets.push(elapsed);
    elapsed += step.delayMs;
  }
  return offsets;
}
