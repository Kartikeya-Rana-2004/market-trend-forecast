import type { ReactNode } from "react";
import { ChartTooltip, ChartTooltipContent } from "@/components/evilcharts/ui/recharts-tooltip";

export const PORTFOLIO = "https://kartikeya-rana.kartikeya-rana-portfolio.workers.dev/";
export const REPO = "https://github.com/Kartikeya-Rana-2004/market-trend-forecast";
export const file = (path: string) => `${REPO}/blob/main/${path}`;
export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const int = (n: number) => Math.round(n).toLocaleString("en-US");
export const pct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`;
export const flat = (c: string) => ({ light: [c] });

export function Section({ title, lead, children, id }: { title: ReactNode; lead?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="wrap pt-28 sm:pt-40">
      <h2 tabIndex={-1} className="m-0 max-w-[20ch] outline-none">{title}</h2>
      {lead && <p className="mt-5 mb-0 max-w-[60ch] text-[1.125rem] text-(--soft)">{lead}</p>}
      <div className="mt-12">{children}</div>
    </section>
  );
}

export const Head = ({ title, note }: { title: string; note?: ReactNode }) => (
  <div className="mb-5"><h3 className="m-0">{title}</h3>{note && <p className="mt-1 mb-0 max-w-[56ch] text-(--soft)">{note}</p>}</div>
);
export const Read = ({ children }: { children: ReactNode }) => <p className="mt-5 mb-0 max-w-[60ch] text-(--soft) [&_b]:font-semibold [&_b]:text-(--ink)">{children}</p>;

/** One bar per row, name on the left and figure on the right. */
export function Bars({ rows, max, format }: { rows: { name: string; value: number; color: string }[]; max?: number; format: (n: number) => string }) {
  const top = max ?? Math.max(...rows.map((r) => r.value));
  return (
    <ul className="m-0 grid list-none gap-5 p-0">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex items-baseline justify-between gap-4"><span>{r.name}</span><span className="num text-right font-semibold">{format(r.value)}</span></div>
          <div className="mt-1.5 rounded-r-[4px] bg-(--wash)"><div className="h-4 rounded-r-[4px]" style={{ width: `${(r.value / top) * 100}%`, background: r.color }} /></div>
        </li>
      ))}
    </ul>
  );
}

export const tip = (label: (r: any) => string, f: (v: any) => string, names: Record<string, string>) => (
  <ChartTooltip cursor={{ stroke: "var(--line-strong)" }} content={<ChartTooltipContent labelFormatter={(_, p) => p?.[0] && label(p[0].payload)}
    formatter={(v, n) => <span className="num flex w-full justify-between gap-5"><span className="text-(--soft)">{names[String(n)] ?? String(n)}</span><span>{f(v)}</span></span>} />} />
);
