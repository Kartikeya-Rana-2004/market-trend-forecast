import { useEffect, useMemo, useRef, useState } from "react";

export type Fan = { mean: number[]; lo: number[]; hi: number[] };

/** History, central forecast and 95% interval on one scale, with a crosshair. */
export function FanChart({ history, fan, horizon }: { history: number[]; fan: Fan; horizon: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setW(e.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const h = w < 600 ? 300 : 420, left = 58, right = 8, top = 12, bottom = 34;
  const n = history.length, total = n + horizon;
  const { lo, hi, ticks } = useMemo(() => {
    const vals = [...history, ...fan.lo.slice(0, horizon), ...fan.hi.slice(0, horizon)];
    const a = Math.min(...vals), b = Math.max(...vals), raw = (b - a) / 4, mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
    const lo = Math.floor(a / step) * step, hi = Math.ceil(b / step) * step;
    return { lo, hi, ticks: Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step) };
  }, [history, fan, horizon]);
  const x = (i: number) => left + (i / (total - 1)) * (w - left - right);
  const y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * (h - top - bottom);
  const line = (vals: number[], from: number) => vals.map((v, i) => `${i ? "L" : "M"}${x(from + i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const last = history[n - 1];
  const up = [last, ...fan.hi.slice(0, horizon)], down = [last, ...fan.lo.slice(0, horizon)];
  const band = `${line(up, n - 1)}${down.map((v, i) => `L${x(n - 1 + i).toFixed(1)} ${y(v).toFixed(1)}`).reverse().join("")}Z`;

  const f = hover !== null && hover >= n ? hover - n : null;
  const value = hover === null ? null : f === null ? history[hover] : fan.mean[f];
  const day = hover === null ? 0 : hover - n + 1;
  return (
    <div ref={box} className="relative" onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        const px = e.clientX - box.current!.getBoundingClientRect().left;
        setHover(Math.min(total - 1, Math.max(0, Math.round(((px - left) / (w - left - right)) * (total - 1)))));
      }}>
      {w > 0 && (
        <svg width={w} height={h} role="img" aria-label={`Simulated price ending at ${last.toFixed(0)}. In ${horizon} days the forecast is ${fan.mean[horizon - 1].toFixed(0)}, with a 95% range from ${fan.lo[horizon - 1].toFixed(0)} to ${fan.hi[horizon - 1].toFixed(0)}.`}>
          {ticks.map((t) => <g key={t}><line x1={left} x2={w - right} y1={y(t)} y2={y(t)} stroke="var(--line)" /><text x={left - 10} y={y(t) + 5} textAnchor="end" fontSize="15" fill="var(--soft)" className="num">{t.toLocaleString("en-US")}</text></g>)}
          <path d={band} fill="var(--accent)" opacity="0.16" />
          <path d={line(history, 0)} fill="none" stroke="var(--ink)" strokeWidth="1.75" strokeLinejoin="round" />
          <path d={line([last, ...fan.mean.slice(0, horizon)], n - 1)} fill="none" stroke="var(--accent)" strokeWidth="2.75" />
          <line x1={x(n - 1)} x2={x(n - 1)} y1={top} y2={h - bottom} stroke="var(--ink)" strokeDasharray="2 4" />
          <text x={x(n - 1)} y={h - 8} textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">Last day</text>
          <text x={left} y={h - 8} fontSize="15" fill="var(--soft)">{n} days earlier</text>
          {hover !== null && value !== null && <g><line x1={x(hover)} x2={x(hover)} y1={top} y2={h - bottom} stroke="var(--line-strong)" /><circle cx={x(hover)} cy={y(value)} r="5" fill={f === null ? "var(--ink)" : "var(--accent)"} stroke="var(--panel)" strokeWidth="2" /></g>}
        </svg>
      )}
      {hover !== null && value !== null && (
        <div className="num pointer-events-none absolute top-2 rounded-lg border bg-(--panel) px-3 py-2 text-base shadow-sm" style={x(hover) > w / 2 ? { right: w - x(hover) + 14 } : { left: x(hover) + 14 }}>
          <div className="text-(--soft)">{f === null ? (day === 0 ? "Last day" : `${-day} ${day === -1 ? "day" : "days"} earlier`) : `${day} ${day === 1 ? "day" : "days"} ahead`}</div>
          <strong>{value.toFixed(1)}</strong>{f !== null && <div>{fan.lo[f].toFixed(0)} to {fan.hi[f].toFixed(0)}</div>}
        </div>
      )}
    </div>
  );
}
