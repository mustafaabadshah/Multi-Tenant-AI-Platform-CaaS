"use client";

import React, { useEffect, useRef } from "react";

interface BowlGlowCanvasProps {
  /** If true, keeps the bowl at q=0 (resting hero state) without scroll expansion—ideal for /login and /register */
  staticMode?: boolean;
}

const SCROLL_KEYS = [
  { q: 0.0, tip: 0.3, half: 0.34, soft: 0.22 },
  { q: 0.03, tip: 0.45, half: 0.38, soft: 0.26 },
  { q: 0.08, tip: 0.65, half: 0.38, soft: 0.22 },
  { q: 0.18, tip: 0.8, half: 0.38, soft: 0.22 },
  { q: 0.4, tip: 0.95, half: 0.38, soft: 0.19 },
  { q: 0.66, tip: 1.05, half: 0.46, soft: 0.16 },
  { q: 0.87, tip: 1.05, half: 0.66, soft: 0.13 },
  { q: 1.15, tip: 1.1, half: 0.9, soft: 0.1 },
  { q: 1.43, tip: 1.3, half: 1.6, soft: 0.1 },
  { q: 1.8, tip: 2.4, half: 3.0, soft: 0.1 },
];

function clamp(v: number, min = 0, max = 1): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function sampleScrollTable(q: number) {
  if (q <= SCROLL_KEYS[0].q) return { ...SCROLL_KEYS[0] };
  const last = SCROLL_KEYS[SCROLL_KEYS.length - 1];
  if (q >= last.q) return { ...last };

  for (let i = 0; i < SCROLL_KEYS.length - 1; i++) {
    const a = SCROLL_KEYS[i];
    const b = SCROLL_KEYS[i + 1];
    if (q >= a.q && q <= b.q) {
      const f = (q - a.q) / (b.q - a.q);
      return {
        q,
        tip: a.tip + (b.tip - a.tip) * f,
        half: a.half + (b.half - a.half) * f,
        soft: a.soft + (b.soft - a.soft) * f,
      };
    }
  }
  return { ...SCROLL_KEYS[0] };
}

function distToSegmentSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const rx = px - projX;
  const ry = py - projY;
  return rx * rx + ry * ry;
}

export default function BowlGlowCanvas({ staticMode = false }: BowlGlowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 96;
    const H = 60;
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;

    const RND = 0.25;
    const N_PTS = 48;
    const polyX = new Float32Array(N_PTS);
    const polyY = new Float32Array(N_PTS);

    const startTime = performance.now();
    const cur = { tip: -0.3, half: 0.3, soft: 0.1 };
    const tgt = { tip: 0.3, half: 0.34, soft: 0.22 };

    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 1280;
      const aspect = vw / vh;

      const q = staticMode ? 0 : window.scrollY / vh;
      const sampled = sampleScrollTable(q);
      tgt.tip = sampled.tip;
      tgt.half = sampled.half;
      tgt.soft = sampled.soft;

      // Intro: 0.25s delay, then 1.05s smoothstep from (-0.3, 0.3, 0.1) to target
      if (elapsed < 0.25) {
        cur.tip = -0.3;
        cur.half = 0.3;
        cur.soft = 0.1;
      } else if (elapsed < 1.3) {
        const u = smoothstep((elapsed - 0.25) / 1.05);
        cur.tip = -0.3 + (tgt.tip - -0.3) * u;
        cur.half = 0.3 + (tgt.half - 0.3) * u;
        cur.soft = 0.1 + (tgt.soft - 0.1) * u;
      } else {
        cur.tip += (tgt.tip - cur.tip) * 0.12;
        cur.half += (tgt.half - cur.half) * 0.12;
        cur.soft += (tgt.soft - cur.soft) * 0.12;
      }

      // Idle breathing drift
      const tip = cur.tip + Math.sin(now * 0.00033 + 1.3) * 0.02;
      const half = cur.half + Math.sin(now * 0.0005) * 0.015;
      const soft = Math.max(0.05, cur.soft);

      const useFlatBand = tip <= 0.02;
      if (!useFlatBand) {
        for (let k = 0; k < N_PTS; k++) {
          const yy = -0.3 + ((tip - -0.3) * k) / (N_PTS - 1);
          const ratio = Math.max(0, 1 - yy / tip);
          polyX[k] = half * aspect * Math.pow(ratio, 0.72);
          polyY[k] = yy;
        }
      }

      for (let y = 0; y < H; y++) {
        const py = (y + 0.5) / H;
        for (let x = 0; x < W; x++) {
          const px = Math.abs((x + 0.5) / W - 0.5) * aspect;

          let sd: number;
          if (useFlatBand) {
            // Before the bowl drops below the top edge, treat as a horizontal band descending from y = tip
            sd = py - tip - RND;
          } else {
            let minDistSq = Infinity;
            for (let k = 0; k < N_PTS - 1; k++) {
              const dSq = distToSegmentSq(
                px,
                py,
                polyX[k],
                polyY[k],
                polyX[k + 1],
                polyY[k + 1]
              );
              if (dSq < minDistSq) minDistSq = dSq;
            }
            const dist = Math.sqrt(minDistSq);
            const inside =
              py < tip &&
              px < half * aspect * Math.pow(Math.max(0, 1 - py / tip), 0.72);
            sd = (inside ? -dist : dist) - RND;
          }

          const g = 1 - smoothstep((sd + soft) / (2 * soft));

          let r: number;
          let gr: number;
          let b: number;

          if (g <= 0) {
            r = 255;
            gr = 255;
            b = 255;
          } else if (g < 0.38) {
            const m = smoothstep(g / 0.38);
            // #ffffff -> #d2daff (210, 218, 255)
            r = 255 + (210 - 255) * m;
            gr = 255 + (218 - 255) * m;
            b = 255;
          } else {
            const m = smoothstep((g - 0.38) / 0.62);
            // #d2daff (210, 218, 255) -> #8fd5f1 (143, 213, 241)
            r = 210 + (143 - 210) * m;
            gr = 218 + (213 - 218) * m;
            b = 255 + (241 - 255) * m;
          }

          const idx = (y * W + x) * 4;
          data[idx] = r | 0;
          data[idx + 1] = gr | 0;
          data[idx + 2] = b | 0;
          data[idx + 3] = 255;
        }
      }

      ctx.putImageData(imgData, 0, 0);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [staticMode]);

  return (
    <div className="atmo" aria-hidden="true">
      <canvas ref={canvasRef} id="bg" width={96} height={60} />
    </div>
  );
}
