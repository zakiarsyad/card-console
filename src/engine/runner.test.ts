import { afterEach, expect, test, vi } from 'vitest';
import { runScenario, cumulativeOffsets } from './runner';
import type { ScenarioDefinition, ScenarioStep, SimEvent } from './types';

const def = (steps: ScenarioStep[]): ScenarioDefinition => ({
  id: 'test',
  name: 'test',
  group: 'happy-path',
  concept: '',
  description: '',
  steps,
});

afterEach(() => vi.useRealTimers());

test('emits step:start/step:done in order then scenario:done', async () => {
  const events: SimEvent[] = [];
  await runScenario(
    def([
      { kind: 'traverse', from: 'merchant', to: 'api-gateway', delayMs: 100 },
      { kind: 'process', from: 'payment-api', delayMs: 50 },
    ]),
    (e) => events.push(e),
    Infinity,
  );

  expect(events.map((e) => e.type)).toEqual([
    'step:start',
    'step:done',
    'step:start',
    'step:done',
    'scenario:done',
  ]);
  expect(events.filter((e) => e.type === 'step:start').map((e) => e.index)).toEqual([0, 1]);
});

test('fanout completes in one delay, not the sum of branches', async () => {
  vi.useFakeTimers();
  const events: SimEvent[] = [];
  const p = runScenario(
    def([
      {
        kind: 'fanout',
        from: 'event-bus',
        to: ['ledger', 'risk-engine', 'notification-service', 'webhook-service'],
        delayMs: 100,
      },
    ]),
    (e) => events.push(e),
    1,
  );

  await vi.advanceTimersByTimeAsync(100);
  await p;

  expect(events.map((e) => e.type)).toEqual(['step:start', 'step:done', 'scenario:done']);
});

test('instant mode schedules no timers and still reaches terminal state', async () => {
  vi.useFakeTimers();
  const events: SimEvent[] = [];
  await runScenario(def([{ kind: 'process', from: 'ledger', delayMs: 99999 }]), (e) => events.push(e), Infinity);

  expect(events.at(-1)?.type).toBe('scenario:done');
  expect(vi.getTimerCount()).toBe(0);
});

test('abort stops execution and never reaches scenario:done', async () => {
  vi.useFakeTimers();
  const ac = new AbortController();
  const events: SimEvent[] = [];
  const p = runScenario(
    def([
      { kind: 'process', from: 'ledger', delayMs: 1000 },
      { kind: 'process', from: 'risk-engine', delayMs: 1000 },
    ]),
    (e) => events.push(e),
    1,
    ac.signal,
  );

  await vi.advanceTimersByTimeAsync(500);
  ac.abort();
  await vi.advanceTimersByTimeAsync(2000);
  await p;

  const types = events.map((e) => e.type);
  expect(types).not.toContain('scenario:done');
  expect(events.filter((e) => e.type === 'step:start')).toHaveLength(1);
  expect(events.filter((e) => e.type === 'step:done')).toHaveLength(0);
});

test('cumulativeOffsets returns scenario-time start offset per step', () => {
  const offsets = cumulativeOffsets(
    def([
      { kind: 'traverse', from: 'merchant', to: 'api-gateway', delayMs: 200 },
      { kind: 'traverse', from: 'api-gateway', to: 'payment-api', delayMs: 200 },
      { kind: 'process', from: 'payment-api', delayMs: 150 },
    ]),
  );
  expect(offsets).toEqual([0, 200, 400]);
});
