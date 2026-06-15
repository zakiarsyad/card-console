import { test, expect } from 'vitest';
import { NODES, EDGES, NODE_W, NODE_H, VIEWBOX_W, VIEWBOX_H } from './nodes';
import { PATH_IDS } from '../../animation/topology';

const EXPECTED = [
 'merchant→api-gateway','api-gateway→payment-api','payment-api→database','payment-api→card-network',
 'payment-api→outbox-worker','outbox-worker→event-bus','event-bus→ledger','event-bus→risk-engine',
 'event-bus→notification-service','event-bus→webhook-service','webhook-service→merchant',
 'webhook-service→dlq','risk-engine→dlq','notification-service→dlq'];

test('topology geometry and path ids', () => {
  const problems: string[] = [];
  for (const k of EXPECTED) if (!PATH_IDS[k]) problems.push(`missing PATH_ID: ${k}`);
  const extra = Object.keys(PATH_IDS).filter(k => !EXPECTED.includes(k));
  if (extra.length) problems.push(`unexpected: ${extra}`);
  for (const e of EDGES) if (e.id !== `path-${e.from}-${e.to}`) problems.push(`bad id ${e.id}`);

  const rects = NODES.map(n => ({id:n.id, x1:n.cx-NODE_W/2, y1:n.cy-NODE_H/2, x2:n.cx+NODE_W/2, y2:n.cy+NODE_H/2}));
  for (const r of rects)
    if (r.x1<0||r.y1<0||r.x2>VIEWBOX_W||r.y2>VIEWBOX_H) problems.push(`out of bounds: ${r.id}`);
  const PAD=8;
  for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++){
    const a=rects[i], b=rects[j];
    if (a.x1<b.x2+PAD && b.x1<a.x2+PAD && a.y1<b.y2+PAD && b.y1<a.y2+PAD)
      problems.push(`overlap: ${a.id} & ${b.id}`);
  }
  expect(NODES.length).toBe(12);
  expect(Object.keys(PATH_IDS).length).toBe(14);
  expect(problems).toEqual([]);
});
