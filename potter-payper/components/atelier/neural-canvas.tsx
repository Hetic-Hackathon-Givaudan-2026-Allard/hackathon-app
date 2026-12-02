'use client';

import { useEffect, useRef } from 'react';

/**
 * Animation "réseau de neurones" dessinée en canvas.
 * La progression (0 → 1 sur `duration` ms) pilote la propagation : couches activées une à une,
 * densité d'impulsions croissante, puis convergence vers le nœud de sortie.
 */

const DEFAULT_LABELS = [
  'frais',
  'chaleureux',
  'gourmand',
  'peu sucré',
  'Asie',
  '45 €/kg',
  'tenue 6 h',
];
const ACCENT = [214, 226, 128]; // vert olive lumineux
const INK = [236, 235, 225];

type Node = { x: number; y: number; layer: number; a: number; phase: number };
type Edge = { from: number; to: number; w: number };
type Pulse = { edge: number; t: number; speed: number };
type Particle = { x: number; y: number; vx: number; vy: number };

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function NeuralCanvas({
  duration,
  labels,
}: {
  duration: number;
  labels?: string[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelKey = (labels?.length ? labels : DEFAULT_LABELS)
    .slice(0, 8)
    .join('\u0000');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const INPUT_LABELS = labelKey.split('\u0000');
    const LAYERS = [INPUT_LABELS.length, 10, 12, 8, 1];

    let w = 0;
    let h = 0;
    let nodes: Node[] = [];
    let edges: Edge[] = [];
    let outgoing: number[][] = [];
    let particles: Particle[] = [];
    const pulses: Pulse[] = [];
    let raf = 0;
    let last = performance.now();
    let burst = 0;
    const start = performance.now();

    function build() {
      const rand = rng(7);
      const padX = Math.max(90, w * 0.14);
      const padY = 36;
      nodes = [];
      LAYERS.forEach((count, li) => {
        const x = padX + (li * (w - padX * 2.1)) / (LAYERS.length - 1);
        for (let i = 0; i < count; i++) {
          const span = h - padY * 2;
          const y =
            count === 1
              ? h / 2
              : padY +
                (span * (i + 0.5)) / count +
                (rand() - 0.5) * (li === 0 ? 0 : 14);
          nodes.push({
            x:
              x +
              (li === 0 || li === LAYERS.length - 1 ? 0 : (rand() - 0.5) * 22),
            y,
            layer: li,
            a: 0,
            phase: rand() * Math.PI * 2,
          });
        }
      });
      edges = [];
      const byLayer = LAYERS.map((_, li) =>
        nodes.map((n, i) => (n.layer === li ? i : -1)).filter((i) => i >= 0),
      );
      for (let li = 0; li < LAYERS.length - 1; li++) {
        for (const from of byLayer[li]) {
          const targets = [...byLayer[li + 1]].sort(
            (a, b) =>
              Math.abs(nodes[a].y - nodes[from].y) -
              Math.abs(nodes[b].y - nodes[from].y),
          );
          const k =
            li === LAYERS.length - 2
              ? 1
              : Math.min(targets.length, 3 + Math.floor(rand() * 3));
          for (let j = 0; j < k; j++)
            edges.push({ from, to: targets[j], w: 0.4 + rand() * 0.6 });
        }
      }
      outgoing = nodes.map(() => []);
      edges.forEach((e, i) => outgoing[e.from].push(i));
      particles = Array.from({ length: Math.round((w * h) / 9000) }, () => ({
        x: rand() * w,
        y: rand() * h,
        vx: (rand() - 0.5) * 0.15,
        vy: (rand() - 0.5) * 0.15,
      }));
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function spawn(edge: number) {
      pulses.push({ edge, t: 0, speed: 0.9 + Math.random() * 0.8 });
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = reduce ? 1 : Math.min(1, (now - start) / duration);
      const time = now / 1000;
      const activeLayer = p * (LAYERS.length - 0.6);
      const converging = p > 0.82;
      const out = nodes.length - 1;

      // Émission d'impulsions depuis les couches déjà atteintes
      if (!reduce) {
        const rate = 18 + p * 70;
        for (let i = 0; i < rate * dt; i++) {
          const e = Math.floor(Math.random() * edges.length);
          if (nodes[edges[e].from].layer <= activeLayer) spawn(e);
        }
      }

      // Avancement des impulsions, activation des nœuds, propagation en chaîne
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pu = pulses[i];
        pu.t += dt * pu.speed * (converging ? 1.8 : 1);
        if (pu.t >= 1) {
          const target = edges[pu.edge].to;
          nodes[target].a = Math.min(1, nodes[target].a + 0.55);
          if (target === out) burst = Math.min(1, burst + 0.08);
          pulses.splice(i, 1);
          if (nodes[target].layer <= activeLayer + 1 && Math.random() < 0.55) {
            const next = outgoing[target];
            if (next.length)
              spawn(next[Math.floor(Math.random() * next.length)]);
          }
        }
      }
      if (pulses.length > 600) pulses.splice(0, pulses.length - 600);
      nodes.forEach((n) => (n.a *= Math.pow(0.12, dt)));
      burst *= Math.pow(0.4, dt);
      if (converging)
        nodes[out].a = Math.max(
          nodes[out].a,
          0.6 + 0.4 * Math.sin(time * 6) ** 2,
        );

      ctx!.clearRect(0, 0, w, h);

      // Fond : nuée de particules connectées
      for (const pt of particles) {
        pt.x += pt.vx * (reduce ? 0 : 60 * dt);
        pt.y += pt.vy * (reduce ? 0 : 60 * dt);
        if (pt.x < 0 || pt.x > w) pt.vx *= -1;
        if (pt.y < 0 || pt.y > h) pt.vy *= -1;
      }
      ctx!.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 6400) {
            ctx!.strokeStyle = rgba(INK, 0.05 * (1 - d2 / 6400));
            ctx!.beginPath();
            ctx!.moveTo(particles[i].x, particles[i].y);
            ctx!.lineTo(particles[j].x, particles[j].y);
            ctx!.stroke();
          }
        }
        ctx!.fillStyle = rgba(INK, 0.12);
        ctx!.fillRect(particles[i].x, particles[i].y, 1.2, 1.2);
      }

      // Connexions (synapses)
      for (const e of edges) {
        const A = nodes[e.from];
        const B = nodes[e.to];
        const reached = A.layer <= activeLayer;
        const heat = Math.max(A.a, B.a);
        const alpha =
          (reached ? 0.07 + heat * 0.35 : 0.025) * e.w +
          (converging && B.layer === LAYERS.length - 1 ? 0.25 : 0);
        ctx!.strokeStyle = heat > 0.3 ? rgba(ACCENT, alpha) : rgba(INK, alpha);
        ctx!.lineWidth = 0.6 + heat * 0.8;
        ctx!.beginPath();
        ctx!.moveTo(A.x, A.y);
        const mx = (A.x + B.x) / 2;
        ctx!.bezierCurveTo(mx, A.y, mx, B.y, B.x, B.y);
        ctx!.stroke();
      }

      // Impulsions lumineuses avec traînée
      ctx!.globalCompositeOperation = 'lighter';
      for (const pu of pulses) {
        const e = edges[pu.edge];
        const A = nodes[e.from];
        const B = nodes[e.to];
        for (let k = 0; k < 5; k++) {
          const t = Math.max(0, pu.t - k * 0.035);
          const mt = 1 - t;
          const mx = (A.x + B.x) / 2;
          const x =
            mt ** 3 * A.x +
            3 * mt * mt * t * mx +
            3 * mt * t * t * mx +
            t ** 3 * B.x;
          const y =
            mt ** 3 * A.y +
            3 * mt * mt * t * A.y +
            3 * mt * t * t * B.y +
            t ** 3 * B.y;
          const r = 2.2 - k * 0.35;
          ctx!.fillStyle = rgba(ACCENT, (1 - k / 5) * 0.9);
          ctx!.beginPath();
          ctx!.arc(x, y, r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // Neurones
      nodes.forEach((n, i) => {
        const reached = n.layer <= activeLayer;
        const isOut = i === out;
        const breathe = 0.5 + 0.5 * Math.sin(time * 2 + n.phase);
        const base = isOut ? 6 : n.layer === 0 ? 3.6 : 2.6;
        const r =
          base + n.a * (isOut ? 6 : 2.5) + (reached ? breathe * 0.4 : 0);
        if (n.a > 0.05 || isOut) {
          const g = ctx!.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 5);
          g.addColorStop(
            0,
            rgba(
              ACCENT,
              (isOut ? 0.5 : 0.35) *
                Math.max(n.a, isOut && converging ? 0.6 : 0.15),
            ),
          );
          g.addColorStop(1, rgba(ACCENT, 0));
          ctx!.fillStyle = g;
          ctx!.beginPath();
          ctx!.arc(n.x, n.y, r * 5, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.fillStyle =
          n.a > 0.25 ? rgba(ACCENT, 1) : rgba(INK, reached ? 0.85 : 0.25);
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx!.fill();
      });

      // Ondes de choc sur le nœud de sortie
      if (converging) {
        const O = nodes[out];
        for (let k = 0; k < 3; k++) {
          const t = (time * 0.8 + k / 3) % 1;
          ctx!.strokeStyle = rgba(ACCENT, (1 - t) * 0.5);
          ctx!.lineWidth = 1.2;
          ctx!.beginPath();
          ctx!.arc(O.x, O.y, 10 + t * 70, 0, Math.PI * 2);
          ctx!.stroke();
        }
        if (burst > 0.05) {
          ctx!.fillStyle = rgba(ACCENT, burst * 0.15);
          ctx!.beginPath();
          ctx!.arc(O.x, O.y, 40 + burst * 60, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
      ctx!.globalCompositeOperation = 'source-over';

      // Étiquettes
      ctx!.font =
        "500 11px 'Futura Now Text', Futura, ui-sans-serif, sans-serif";
      ctx!.textBaseline = 'middle';
      ctx!.textAlign = 'right';
      nodes.forEach((n, i) => {
        if (n.layer !== 0) return;
        ctx!.fillStyle = n.a > 0.25 ? rgba(ACCENT, 1) : rgba(INK, 0.55);
        ctx!.fillText(INPUT_LABELS[i], n.x - 12, n.y);
      });
      const O = nodes[out];
      ctx!.textAlign = 'center';
      ctx!.font =
        "600 12px 'Futura Now Headline', Futura, ui-sans-serif, sans-serif";
      ctx!.fillStyle = rgba(converging ? ACCENT : INK, converging ? 1 : 0.4);
      ctx!.fillText(
        converging ? 'Meilleur produit' : '?',
        O.x,
        O.y + (converging ? 34 : 22),
      );

      if (!reduce) raf = requestAnimationFrame(frame);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [duration, labelKey]);

  return <canvas ref={canvasRef} className="size-full" aria-hidden />;
}
