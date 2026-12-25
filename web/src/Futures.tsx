import { token } from "./ui/token";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { changes, N, normal, prices, random } from "./data";
import { usd } from "./ui/kit";

const PAST = 170, AHEAD = 63, COUNT = 140;
const avg = changes.reduce((a, b) => a + b, 0) / changes.length, sd = Math.sqrt(changes.reduce((s, c) => s + (c - avg) ** 2, 0) / changes.length);
const past = prices.slice(-PAST), last = prices[N - 1];

/** The last stretch of the made-up price, then 140 ways it could go on with the same daily ups and downs. */
export function Futures() {
  const canvas = useRef<HTMLCanvasElement>(null), shown = useRef(0), still = useReducedMotion();
  const [seed, setSeed] = useState(7);
  const { paths, low, high } = useMemo(() => {
    const r = random(seed);
    const paths = Array.from({ length: COUNT }, () => { let p = last; return [p, ...Array.from({ length: AHEAD }, () => (p *= Math.exp(avg + sd * normal(r))))]; });
    const ends = paths.map((p) => p[AHEAD]).sort((a, b) => a - b);
    return { paths, low: ends[Math.floor(COUNT * 0.05)], high: ends[Math.ceil(COUNT * 0.95) - 1] };
  }, [seed]);

  useEffect(() => {
    const el = canvas.current!;
    const draw = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), g = el.getContext("2d")!;
      if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const phone = w < 700, turn = w * (phone ? 0.4 : 0.46), t = shown.current * AHEAD;
      const x = (d: number) => (d <= 0 ? turn + (d / (PAST - 1)) * turn : turn + (d / AHEAD) * (w - turn));
      const y = (p: number) => h * (phone ? 0.66 : 0.6) - Math.log(p / last) * h * (phone ? 0.75 : 0.95);
      g.lineJoin = "round"; g.lineCap = "round";
      const line = (p: number[], from: number, to: number) => {
        g.beginPath();
        for (let i = 0; i <= Math.min(p.length - 1, Math.ceil(to)); i++) {
          const f = Math.min(1, to - i + 1), v = i && f < 1 ? p[i - 1] + (p[i] - p[i - 1]) * f : p[i];
          g[i ? "lineTo" : "moveTo"](x(from + (i && f < 1 ? i - 1 + f : i)), y(v));
        }
        g.stroke();
      };
      const wide = Math.max(3, w / 150);
      paths.forEach((p, i) => {
        const up = p[AHEAD] >= last;
        g.strokeStyle = i % 5 === 0 ? (up ? token("--peach") : token("--orange-light")) : token("--cream");
        g.globalAlpha = i % 5 === 0 ? 0.5 : 0.17; g.lineWidth = i % 5 === 0 ? wide * 0.5 : wide;
        line(p, 0, t);
      });
      g.globalAlpha = 1; g.strokeStyle = token("--cream"); g.lineWidth = Math.max(2.5, w / 420);
      line(past, 1 - PAST, PAST);
      g.fillStyle = token("--cream"); g.beginPath(); g.arc(turn, y(last), g.lineWidth * 2.2, 0, 7); g.fill();
      g.font = `500 ${phone ? 14 : 16}px "Instrument Sans", sans-serif`; g.textAlign = "center"; g.fillText("Today", turn, y(last) + 36);
    };
    const size = new ResizeObserver(draw);
    size.observe(el); document.fonts.ready.then(draw);
    let run: { stop: () => void } | null = null;
    if (still) { shown.current = 1; draw(); } else { shown.current = 0; run = animate(0, 1, { duration: 2.6, ease: [0.3, 0.1, 0.2, 1], onUpdate: (v) => { shown.current = v; draw(); } }); }
    return () => { size.disconnect(); run?.stop(); };
  }, [paths, still]);

  return (
    <section id="top" className="futures">
      <canvas ref={canvas} role="img" aria-label={`A made-up share price up to today, then ${COUNT} possible futures spreading out like a fan. Nine in ten end between ${usd(low)} and ${usd(high)}.`} />
      <div className="futures-text">
        <h1 tabIndex={-1}>Twenty models tried to predict this price. None clearly did.</h1>
        <button type="button" className="btn btn-main" onClick={() => setSeed((s) => s + 1)}>Draw new futures</button>
      </div>
      <p className="futures-note num" aria-live="polite">The price is made up, so I know nothing in its past can predict it. Starting from {usd(last)}, nine in ten of these futures end between {usd(low)} and {usd(high)} after three months.</p>
    </section>
  );
}
