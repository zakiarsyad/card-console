import type { NodeId } from '../engine/types';
import { EDGES } from '../components/topology/nodes';

export const PATH_IDS: Record<string, string> = Object.fromEntries(
  EDGES.map((e) => [`${e.from}→${e.to}`, e.id]),
);

const REVERSE_PATH_IDS: Record<string, string> = Object.fromEntries(
  EDGES.map((e) => [`${e.to}→${e.from}`, e.id]),
);

export function pathId(from: NodeId, to: NodeId): string | undefined {
  return PATH_IDS[`${from}→${to}`];
}

export interface ResolvedPath {
  id: string;
  reversed: boolean;
}

export function resolvePath(from: NodeId, to: NodeId): ResolvedPath | undefined {
  const forward = PATH_IDS[`${from}→${to}`];
  if (forward) return { id: forward, reversed: false };
  const reverse = REVERSE_PATH_IDS[`${from}→${to}`];
  if (reverse) return { id: reverse, reversed: true };
  return undefined;
}
