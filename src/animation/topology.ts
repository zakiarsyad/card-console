import type { NodeId } from '../engine/types';
import { EDGES } from '../components/topology/nodes';

export const PATH_IDS: Record<string, string> = Object.fromEntries(
  EDGES.map((e) => [`${e.from}→${e.to}`, e.id]),
);

export function pathId(from: NodeId, to: NodeId): string | undefined {
  return PATH_IDS[`${from}→${to}`];
}
