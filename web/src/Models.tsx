import { usePhone } from "./ui/phone";
import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/affectui/segmented-control";
import { type DataColumn, SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { at, data, gap, HORIZONS, key, type Model, N, others, prices, walk } from "./data";
import { FanChart } from "./FanChart";
import { Head, pct, Read, Section, usd } from "./ui/kit";

const history = prices.slice(-250);
const CONTROLS: [string, string, number, [string, string][]][] = [
  ["Looks back at", "Days of past prices or changes (p)", 0, [["0", "None"], ["1", "1 day"], ["2", "2 days"], ["3", "3 days"]]],
  ["Works with", "Raw price or daily change (d)", 1, [["0", "The price"], ["1", "Daily change"]]],
  ["Learns from", "Its own recent misses (q)", 2, [["0", "None"], ["1", "1 miss"], ["2", "2 misses"]]],
];
const label = (m: Model) => (m === walk ? "Random walk (0,1,0)" : `ARIMA (${key(m.order)})`);
const ranked = [...data.models].sort((a, b) => a.aic - b.aic);

export function Models() {
  const [order, setOrder] = useState([1, 1, 1]), [ahead, setAhead] = useState("63");
  const model = data.models.find((m) => key(m.order) === key(order))!, words = HORIZONS.find((h) => h.value === ahead)!.label, g = gap(model, ahead), days = Number(ahead);
  const set = (i: number) => (v: string) => setOrder((o) => {
    const next = o.map((x, j) => (j === i ? Number(v) : x));
    return next[0] === 0 && next[1] === 0 ? (i === 0 ? [0, 1, next[2]] : [1, 0, next[2]]) : next;
  });
  const verdict = Math.abs(g) < 0.02 ? "about the same as guessing no change" : g > 0 ? `${pct(g)} worse than guessing no change` : `${pct(-g)} better than guessing no change`;
  return (
    <Section id="models" title="Build a forecast and see how far off it lands" lead="ARIMA is a standard family of forecasting models. It predicts the next price from recent prices and from its own recent mistakes. Pick the settings and the chart redraws.">
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2 xl:grid-cols-[auto_auto_auto_auto] xl:justify-between">
        {CONTROLS.map(([name, note, i, opts]) => <div key={name}><div className="font-semibold">{name}</div><div className="mb-2 text-(--soft)">{note}</div><SegmentedControl variant="tray" aria-label={note} options={opts.map(([value, l]) => ({ value, label: l }))} value={String(order[i])} onChange={set(i)} /></div>)}
        <div><div className="font-semibold">Forecasts</div><div className="mb-2 text-(--soft)">How far ahead</div><SegmentedControl variant="tray" aria-label="How far ahead" options={HORIZONS} value={ahead} onChange={setAhead} /></div>
      </div>
      <div className="mt-10"><FanChart history={history} fan={model} horizon={days} /></div>
      <ul className="m-0 mt-4 flex list-none flex-wrap gap-x-6 gap-y-1 p-0"><li className="flex items-center gap-2"><i className="h-[3px] w-6 bg-(--ink)" />Price so far</li><li className="flex items-center gap-2"><i className="h-[3px] w-6 bg-(--accent)" />Forecast</li><li className="flex items-center gap-2"><i className="h-4 w-6 bg-(--accent) opacity-20" />Likely range</li></ul>
      <dl className="num mt-12 mb-0 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
        <div><dt className="text-(--soft)">Over {words}, this model was</dt><dd className="m-0 mt-1 text-[1.6rem] leading-[1.15] font-semibold tracking-[-0.02em]">{verdict}</dd></div>
        <div><dt className="text-(--soft)">Its typical miss</dt><dd className="stat">{usd(at(model.rmse, ahead))}</dd></div>
        <div><dt className="text-(--soft)">Guessing no change</dt><dd className="stat">{usd(at(data.naive.last, ahead))}</dd></div>
        <div><dt className="text-(--soft)">Price stayed in its range</dt><dd className="stat">{pct(model.coverage95, 1)}</dd></div>
      </dl>
      <Read>Each miss is measured from 12 different dates, so a gap of a few percent could be luck. The range is meant to hold the price 95% of the time. {model.coverage95 > 0.96 ? "This one held it more often, so it is wider than it needs to be." : ""}</Read>
      <Compare ahead={ahead} model={model} pick={setOrder} />
    </Section>
  );
}

const L = -0.05, R = 0.2;
function Compare({ ahead, model, pick }: { ahead: string; model: Model; pick: (o: number[]) => void }) {
  const [over, setOver] = useState<Model | null>(null), show = over ?? model;
  // A phone gets a narrower, taller drawing, so the words stay readable.
  const narrow = usePhone(700), W = narrow ? 390 : 760, ROW = narrow ? 170 : 122, x = (v: number) => 20 + ((v - L) / (R - L)) * (W - 40);
  const rows = useMemo(() => HORIZONS.map((h) => {
    // Models with almost the same error stack upwards so each one can be seen.
    const placed: number[] = [];
    return { ...h, dots: [...others].sort((a, b) => gap(a, h.value) - gap(b, h.value)).map((m) => { const p = x(gap(m, h.value)); let level = 0; while (placed.some((q, i) => q === level && i % 2 === 0 && Math.abs(placed[i + 1] - p) < 9)) level++; placed.push(level, p); return { m, p, level }; }) };
  }), [narrow]);
  const all = HORIZONS.flatMap((h) => others.map((m) => gap(m, h.value))), best = Math.min(...all), worst = Math.max(...all);
  return (
    <div className="mt-24 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div><Head title={`All ${others.length} models against guessing no change`} note="Each dot is a model. Dots left of the line did better than guessing no change, and dots to the right did worse." />
        <Read>The best result anywhere is {pct(-best, 1)} better. The worst is {pct(worst, 1)} worse, over three months. The bunch on the right all assume the past upward drift carries on, and it didn&rsquo;t.</Read>
        <p className="num mt-5 mb-0 min-h-[3.2em]" aria-live="polite"><b>{label(show)}</b><br /><span className="text-(--soft)">{HORIZONS.map((h) => `${gap(show, h.value) > 0 ? "+" : ""}${pct(gap(show, h.value), 1)} at ${h.label}`).join(", ")}</span></p></div>
      <div><svg viewBox={`0 0 ${W} ${ROW * 3 + 40}`} className="block w-full" role="group" aria-label="Error of each model compared with guessing no change">
        {[-0.05, 0, 0.05, 0.1, 0.15, 0.2].map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1="4" y2={ROW * 3} stroke={v ? "var(--line)" : "var(--ink)"} strokeWidth={v ? 1 : 1.5} /><text x={x(v)} y={ROW * 3 + 26} textAnchor="middle" fontSize="15" fontWeight="500" fill="var(--soft)">{v ? `${v > 0 ? "+" : ""}${Math.round(v * 100)}%` : "Same"}</text></g>)}
        {rows.map((r, i) => (
          <g key={r.value}>
            <text x="20" y={ROW * i + 24} fontSize="16" fontWeight="600" fill="var(--ink)">{r.label}</text>
            <line x1="20" x2={W - 20} y1={ROW * (i + 1) - 9} y2={ROW * (i + 1) - 9} stroke="var(--line)" />
            {r.dots.map(({ m, p, level }) => <circle key={key(m.order)} cx={p} cy={ROW * (i + 1) - 16 - level * 8.6} r={m === show ? 6.5 : 4.2} fill={m === show ? "var(--over)" : "var(--accent)"} stroke="var(--white)" strokeWidth="1" className="cursor-pointer" onPointerEnter={() => setOver(m)} onPointerLeave={() => setOver(null)} onClick={() => pick(m.order)}><title>{`${label(m)}: ${pct(gap(m, r.value), 1)} at ${r.label}`}</title></circle>)}
          </g>
        ))}
      </svg></div>
    </div>
  );
}

type Row = { model: string; fit: number; week: number; month: number; quarter: number; range: number };
export function Table() {
  const rows: Row[] = ranked.map((m) => ({ model: label(m), fit: m.aic - ranked[0].aic, week: at(m.rmse, 5), month: at(m.rmse, 21), quarter: at(m.rmse, 63), range: m.coverage95 }));
  const money = (v: unknown) => `$${(v as number).toFixed(1)}`;
  const columns: DataColumn<Row>[] = [
    { key: "model", label: "Model", sortable: true },
    { key: "fit", label: "Points behind", sortable: true, numeric: true, render: (v) => (v as number).toFixed(1) },
    { key: "week", label: "Miss, 1 week", sortable: true, numeric: true, render: money },
    { key: "month", label: "1 month", sortable: true, numeric: true, render: money },
    { key: "quarter", label: "3 months", sortable: true, numeric: true, render: money },
    { key: "range", label: "Stayed in range", sortable: true, numeric: true, render: (v) => pct(v as number, 1) },
  ];
  return (
    <Section title="Adding settings didn’t help" lead="A score called AIC rewards a model for fitting the past and takes points off for every extra setting. The plain random walk ties for first place.">
      <SortableDataTable rows={rows} columns={columns} rowKey="model" defaultSort={{ key: "fit", direction: "asc" }} caption="All 21 models" />
      <Read>Select a column heading to sort by it. The numbers in brackets are the three settings from the controls above. The first score is only a fair comparison between models with the same middle number. Every model learned from the first {(N - 63 * 12).toLocaleString("en-US")} days.</Read>
    </Section>
  );
}
