import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(MotionPathPlugin);

const SVG_NS = 'http://www.w3.org/2000/svg';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface DotOptions {
  color: string;
  durationMs: number;
  reversed: boolean;
  onArrive?: () => void;
}

export function animateDot(svg: SVGSVGElement, pathId: string, opts: DotOptions): void {
  const path = svg.querySelector<SVGPathElement>(`#${pathId}`);
  if (!path) {
    opts.onArrive?.();
    return;
  }

  const dot = document.createElementNS(SVG_NS, 'circle');
  dot.setAttribute('r', '4.5');
  dot.setAttribute('class', 'dot');
  dot.style.fill = opts.color;
  svg.appendChild(dot);

  const seconds = Math.max(opts.durationMs, 0) / 1000;
  gsap.to(dot, {
    duration: seconds,
    ease: 'none',
    motionPath: {
      path,
      align: path,
      alignOrigin: [0.5, 0.5],
      start: opts.reversed ? 1 : 0,
      end: opts.reversed ? 0 : 1,
    },
    onComplete: () => {
      dot.remove();
      opts.onArrive?.();
    },
  });
}

export function pulseNode(svg: SVGSVGElement, nodeId: string): void {
  if (prefersReducedMotion()) return;
  const box = svg.querySelector<SVGRectElement>(`g[data-node="${nodeId}"] .node-box`);
  if (!box) return;
  gsap.fromTo(box, { opacity: 0.35 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
}

export function pathLength(svg: SVGSVGElement, pathId: string): number {
  const path = svg.querySelector<SVGPathElement>(`#${pathId}`);
  return path ? path.getTotalLength() : 0;
}

export function clearDots(svg: SVGSVGElement): void {
  gsap.killTweensOf(svg.querySelectorAll('.dot'));
  svg.querySelectorAll('.dot').forEach((d) => d.remove());
}
