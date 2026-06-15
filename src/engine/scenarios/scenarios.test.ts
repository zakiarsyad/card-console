import { expect, test } from 'vitest';
import { SCENARIOS } from './index';
import { runScenario } from '../runner';
import { resolvePath } from '../../animation/topology';
import { NODES } from '../../components/topology/nodes';
import type { NodeId, SimEvent } from '../types';

const VALID_NODES = new Set<NodeId>(NODES.map((n) => n.id));
const MOVING_KINDS = new Set(['traverse', 'fanout', 'webhook', 'dlq']);

test('there are exactly 21 scenarios with unique ids', () => {
  expect(SCENARIOS).toHaveLength(21);
  expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(21);
});

test('every step references valid nodes and existing topology paths', () => {
  const problems: string[] = [];

  for (const scenario of SCENARIOS) {
    if (scenario.steps.length === 0) problems.push(`${scenario.id}: no steps`);

    scenario.steps.forEach((step, i) => {
      const where = `${scenario.id}[${i}] (${step.kind})`;
      if (step.from && !VALID_NODES.has(step.from)) problems.push(`${where}: bad from "${step.from}"`);

      const targets = Array.isArray(step.to) ? step.to : step.to ? [step.to] : [];
      for (const t of targets) if (!VALID_NODES.has(t)) problems.push(`${where}: bad to "${t}"`);

      if (MOVING_KINDS.has(step.kind) && step.from) {
        for (const t of targets) {
          if (!resolvePath(step.from, t)) problems.push(`${where}: no path ${step.from}→${t}`);
        }
      }

      if (step.logEntry && !VALID_NODES.has(step.logEntry.node)) {
        problems.push(`${where}: bad log node "${step.logEntry.node}"`);
      }
    });
  }

  expect(problems).toEqual([]);
});

test('every scenario reaches a terminal state in instant mode', async () => {
  for (const scenario of SCENARIOS) {
    const events: SimEvent[] = [];
    await runScenario(scenario, (e) => events.push(e), Infinity);

    expect(events.at(-1)?.type, scenario.id).toBe('scenario:done');
    expect(events.filter((e) => e.type === 'step:start'), scenario.id).toHaveLength(scenario.steps.length);
    expect(events.filter((e) => e.type === 'step:done'), scenario.id).toHaveLength(scenario.steps.length);
  }
});
