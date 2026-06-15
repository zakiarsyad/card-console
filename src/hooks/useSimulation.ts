import { useCallback, useRef, useState } from 'react';
import type { CBState, LogEntry, NodeId, NodeState, ScenarioStep, SimEvent, SpeedMultiplier } from '../engine/types';
import { cumulativeOffsets, runScenario } from '../engine/runner';
import { getScenario } from '../engine/scenarios';
import { resolvePath } from '../animation/topology';
import { animateDot, clearDots, pathLength, prefersReducedMotion, pulseNode } from '../animation/dot';
import { NODES } from '../components/topology/nodes';

export type SimStatus = 'idle' | 'running' | 'done';

export interface MerchantEvent {
  id: number;
  event: string;
  count?: number;
}

const MOVING_KINDS = new Set<ScenarioStep['kind']>(['traverse', 'fanout', 'webhook', 'dlq']);

// Dots travel at a constant velocity (px/sec at 1×), so every segment moves at the same
// visual speed regardless of path length. Clamped so very short / very long paths stay watchable.
const PX_PER_SEC = 300;
const MIN_MOVE_MS = 280;
const MAX_MOVE_MS = 1300;

function moveMs(lengthPx: number): number {
  if (lengthPx <= 0) return MIN_MOVE_MS;
  return Math.min(MAX_MOVE_MS, Math.max(MIN_MOVE_MS, (lengthPx / PX_PER_SEC) * 1000));
}

function idleNodeStates(): Record<NodeId, NodeState> {
  return Object.fromEntries(NODES.map((n) => [n.id, 'idle'])) as Record<NodeId, NodeState>;
}

export function useSimulation(speed: SpeedMultiplier) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const eventSeq = useRef(0);

  const [status, setStatus] = useState<SimStatus>('idle');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [nodeStates, setNodeStates] = useState<Record<NodeId, NodeState>>(idleNodeStates);
  const [cbState, setCbState] = useState<CBState>('CLOSED');
  const [dlqCount, setDlqCount] = useState(0);
  const [queueDepth, setQueueDepth] = useState(0);
  const [drift, setDrift] = useState(false);
  const [merchantEvents, setMerchantEvents] = useState<MerchantEvent[]>([]);

  const setNode = useCallback((id: NodeId, state: NodeState) => {
    setNodeStates((prev) => (prev[id] === state ? prev : { ...prev, [id]: state }));
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (svgRef.current) clearDots(svgRef.current);
    setStatus('idle');
    setLogs([]);
    setNodeStates(idleNodeStates());
    setCbState('CLOSED');
    setDlqCount(0);
    setQueueDepth(0);
    setDrift(false);
    setMerchantEvents([]);
  }, []);

  const run = useCallback(
    (scenarioId: string) => {
      const def = getScenario(scenarioId);
      if (!def) return;

      reset();
      const ac = new AbortController();
      abortRef.current = ac;
      setStatus('running');

      const offsets = cumulativeOffsets(def);
      // Reduced motion: collapse the whole timeline so the final state is applied immediately.
      const activeSpeed = prefersReducedMotion() ? Infinity : speedRef.current;
      const svg = svgRef.current;

      const emit = (e: SimEvent) => {
        if (e.type === 'scenario:done') {
          setStatus('done');
          return;
        }
        if (!e.step || e.index === undefined) return;
        const step = e.step;

        if (e.type === 'step:start') {
          if (svg && MOVING_KINDS.has(step.kind) && step.from) {
            const targets = Array.isArray(step.to) ? step.to : step.to ? [step.to] : [];
            const color = `var(--color-${step.from})`;
            const reduced = prefersReducedMotion();
            for (const target of targets) {
              const resolved = resolvePath(step.from, target);
              if (resolved) {
                const durationMs =
                  activeSpeed === Infinity || reduced ? 0 : moveMs(pathLength(svg, resolved.id)) / activeSpeed;
                animateDot(svg, resolved.id, { color, durationMs, reversed: resolved.reversed });
              }
            }
          }
          return;
        }

        // step:done
        if (step.logEntry) {
          const entry: LogEntry = { ...step.logEntry, offsetMs: offsets[e.index] };
          setLogs((prev) => [...prev, entry]);
        }
        applyStepEffects(step);
      };

      const applyStepEffects = (step: ScenarioStep) => {
        const isError = step.logEntry?.level === 'error';
        const targets = Array.isArray(step.to) ? step.to : step.to ? [step.to] : [];

        switch (step.kind) {
          case 'traverse':
            if (step.from) setNode(step.from, 'done');
            for (const t of targets) {
              setNode(t, 'active');
              if (svg) pulseNode(svg, t);
            }
            break;
          case 'fanout':
            if (step.from) setNode(step.from, 'done');
            for (const t of targets) {
              setNode(t, 'active');
              if (svg) pulseNode(svg, t);
            }
            break;
          case 'process':
            if (step.from) {
              setNode(step.from, isError ? 'error' : 'done');
              if (svg) pulseNode(svg, step.from);
            }
            break;
          case 'retry':
            if (step.from && svg) pulseNode(svg, step.from);
            break;
          case 'webhook':
            setNode('webhook-service', 'done');
            for (const t of targets) {
              setNode(t, 'done');
              if (svg) pulseNode(svg, t);
            }
            if (typeof step.meta?.event === 'string') {
              const event = step.meta.event;
              const count = typeof step.meta.count === 'number' ? step.meta.count : undefined;
              setMerchantEvents((prev) => [...prev, { id: eventSeq.current++, event, count }]);
            }
            break;
          case 'dlq':
            if (step.from) setNode(step.from, 'dlq');
            setDlqCount((n) => n + 1);
            if (svg) pulseNode(svg, 'dlq');
            break;
          case 'terminate':
            if (step.from) setNode(step.from, 'error');
            break;
          case 'state':
            if (step.meta?.cb) setCbState(step.meta.cb as CBState);
            if (step.meta?.drift) {
              setDrift(true);
              setNode('ledger', 'error');
            }
            if (typeof step.meta?.queueDepth === 'number') setQueueDepth(step.meta.queueDepth);
            if (typeof step.meta?.dlqCount === 'number') setDlqCount(step.meta.dlqCount);
            break;
          case 'log':
            break;
        }
      };

      const resolveDelayMs = (step: ScenarioStep): number => {
        if (svg && MOVING_KINDS.has(step.kind) && step.from) {
          const targets = Array.isArray(step.to) ? step.to : step.to ? [step.to] : [];
          let max = 0;
          for (const t of targets) {
            const r = resolvePath(step.from, t);
            if (r) max = Math.max(max, moveMs(pathLength(svg, r.id)));
          }
          if (max > 0) return max;
        }
        return step.delayMs;
      };

      runScenario(def, emit, activeSpeed, { signal: ac.signal, resolveDelayMs }).catch(() => undefined);
    },
    [reset, setNode],
  );

  return {
    svgRef,
    status,
    logs,
    nodeStates,
    cbState,
    dlqCount,
    queueDepth,
    drift,
    merchantEvents,
    run,
    reset,
  };
}
