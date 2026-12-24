import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/affectui/segmented-control";
import { type DataColumn, SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart";
import { Footer, Header, int, pct, repo, Section, Swap } from "@/ui/kit";
import data from "./data/forecast.json";
import { FanChart } from "./FanChart";

const { Bar, Grid, Tooltip, XAxis, YAxis } = EvilBarChart;
const REPO = "market-trend-forecast";
type Model = (typeof data.models)[number];
const key = (o: number[]) => o.join(",");
const label = (o: number[]) => (key(o) === "0,1,0" ? "Random walk with drift (0,1,0)" : `ARIMA (${key(o)})`);
const models = [...data.models].sort((a, b) => a.aic - b.aic);
const walk = data.models.find((m) => key(m.order) === "0,1,0")!;
const HORIZONS = [{ value: "5", label: "1 week" }, { value: "21", label: "1 month" }, { value: "63", label: "3 months" }];
const nums = (ns: number[]) => ns.map((n) => ({ value: String(n), label: String(n) }));
const h = (m: { [k: string]: number }, k: string) => m[k];

type Row = { model: string; aic: number; week: number; month: number; quarter: number; coverage: number };

export default function App() {
  const [order, setOrder] = useState([1, 1, 1]);
  const [horizon, setHorizon] = useState("63");
  const model: Model = data.models.find((m) => key(m.order) === key(order))!;
  const history = useMemo(() => data.history.slice(-250), []);
  const set = (i: number) => (v: string) => setOrder((o) => {
    const next = o.map((x, j) => (j === i ? Number(v) : x));
    return next[0] === 0 && next[1] === 0 ? (i === 0 ? [0, 1, next[2]] : [1, 0, next[2]]) : next;
  });

  const err = h(model.rmse, horizon), base = h(data.naive.last, horizon), gap = err / base - 1;
  const isWalk = key(order) === "0,1,0";
  const words = HORIZONS.find((x) => x.value === horizon)!.label;
  const verdict = Math.abs(gap) < 0.02 ? `Over ${words}, this model does about as well as guessing no change` : gap > 0 ? `Over ${words}, this model does ${pct(gap)} worse than guessing no change` : `Over ${words}, this model does ${pct(-gap)} better than guessing no change`;

  const rows: Row[] = models.map((m) => ({ model: label(m.order), aic: m.aic, week: h(m.rmse, "5"), month: h(m.rmse, "21"), quarter: h(m.rmse, "63"), coverage: m.coverage95 }));
  const one = (v: unknown) => (v as number).toFixed(1);
  const columns: DataColumn<Row>[] = [
    { key: "model", label: "Model", sortable: true },
    { key: "aic", label: "AIC", sortable: true, numeric: true, render: one },
    { key: "week", label: "Error, 1 week", sortable: true, numeric: true, render: one },
    { key: "month", label: "1 month", sortable: true, numeric: true, render: one },
    { key: "quarter", label: "3 months", sortable: true, numeric: true, render: one },
    { key: "coverage", label: "In 95% range", sortable: true, numeric: true, render: (v) => pct(v as number, 1) },
  ];
  const returns = data.returns.counts.map((count, i) => ({ change: `${(((data.returns.edges[i] + data.returns.edges[i + 1]) / 2) * 100).toFixed(1)}%`, count }));

  return (
    <div id="top">
      <Header title="Forecasting a random walk" source={repo(REPO)} />
      <main>
        <div className="wrap pt-6">
          <h1 className="m-0 max-w-[21ch] text-[clamp(2.5rem,6.6vw,5rem)] leading-[0.98] font-bold tracking-[-0.03em]">{data.models.length - 1} forecasting models, and none clearly beats a random walk</h1>
          <p className="mt-5 mb-0 max-w-[56ch] text-[1.1875rem] text-(--soft)">I fitted ARIMA models to a simulated price that moves at random. Change the settings and see how little the forecast gains.</p>
        </div>

        <section aria-label="Forecast" className="wrap mt-9">
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:flex lg:flex-wrap">
            {([["Past values (p)", 0, [0, 1, 2, 3]], ["Differencing (d)", 1, [0, 1]], ["Past errors (q)", 2, [0, 1, 2]]] as [string, number, number[]][]).map(([name, i, opts]) => (
              <div key={name}><div className="mb-1.5 font-semibold">{name}</div><SegmentedControl aria-label={name} size="lg" variant="tray" options={nums(opts)} value={String(order[i])} onChange={set(i)} /></div>
            ))}
            <div><div className="mb-1.5 font-semibold">Look ahead</div><SegmentedControl aria-label="Look ahead" size="lg" variant="tray" options={HORIZONS} value={horizon} onChange={setHorizon} /></div>
          </div>

          <div className="mt-6 rounded-[10px] border bg-(--panel) p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
              <h2 className="m-0 text-xl font-bold">Simulated price, {label(order)}</h2>
              <div className="flex flex-wrap gap-x-5 text-base"><span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-(--ink)" />Price</span><span className="flex items-center gap-2"><i className="h-[3px] w-5 bg-(--accent)" />Forecast</span><span className="flex items-center gap-2"><i className="h-4 w-5 bg-(--accent) opacity-20" />95% range</span></div>
            </div>
            <div className="mt-4"><FanChart history={history} fan={model} horizon={Number(horizon)} /></div>
          </div>
          <div className="mt-6 grid items-baseline gap-x-12 gap-y-3 lg:grid-cols-[1.2fr_1fr]" aria-live="polite">
            <p className="m-0 text-[1.5rem] leading-snug font-semibold tracking-[-0.01em]"><Swap>{verdict}</Swap></p>
            <p className="num m-0 text-(--soft)">Error {err.toFixed(1)} against {base.toFixed(1)}, in price units. {isWalk ? "This is the random walk itself." : "Averaged over 12 past dates, so small gaps are noise."}</p>
          </div>
        </section>

        <Section title="More settings didn’t earn their place" lead={`AIC scores fit and charges for complexity, so lower is better. The random walk scores ${walk.aic.toLocaleString("en-US")}. One model ties it to within 0.1, and the rest score worse. Sort any column to compare.`}>
          <SortableDataTable rows={rows} columns={columns} rowKey="model" defaultSort={{ key: "aic", direction: "asc" }} caption="All fitted models" />
          <p className="num mt-5 max-w-[66ch] text-(--soft)">Guessing no change at all gives errors of {h(data.naive.last, "5").toFixed(1)}, {h(data.naive.last, "21").toFixed(1)} and {h(data.naive.last, "63").toFixed(1)}. A few models edge below that at some distances, by amounts 12 test dates can’t separate from luck. AIC is only comparable between models with the same differencing.</p>
        </Section>

        <Section title="The price wanders, but its daily changes don’t" lead="The Dickey-Fuller test asks whether a series keeps returning to a stable level. Models like these need one that does.">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_1.4fr]">
            <dl className="num m-0 grid grid-cols-1 gap-7">
              <div><dt className="font-semibold">Price level</dt><dd className="m-0 mt-1">Test statistic {data.adf.level.stat.toFixed(2)}, p = {data.adf.level.p.toFixed(2)}. No sign of a stable level.</dd></div>
              <div><dt className="font-semibold">Daily change</dt><dd className="m-0 mt-1">Test statistic {data.adf.diff.stat.toFixed(2)}, p &lt; 0.001. Stable, so d = 1 is the right choice.</dd></div>
              <div><dt className="font-semibold">Average daily change</dt><dd className="m-0 mt-1">{pct(data.returns.mean, 3)}, with a typical swing of {pct(data.returns.sd, 1)}. The noise is far larger than the trend.</dd></div>
            </dl>
            <div>
              <h3 className="m-0 mb-3 font-semibold">Daily changes across {int(data.n)} days</h3>
              <EvilBarChart data={returns} config={{ count: { label: "Days", colors: { light: ["#1d3fd1"] } } }} barRadius={2} barCategoryGap={2} className="h-72 w-full">
                <Grid />
                <XAxis dataKey="change" minTickGap={40} fontSize={15} />
                <YAxis width={40} fontSize={15} />
                <Tooltip />
                <Bar dataKey="count" />
              </EvilBarChart>
            </div>
          </div>
        </Section>

        <Section title="How the test works">
          <ol className="m-0 grid list-none gap-x-12 gap-y-8 p-0 md:grid-cols-3">
            <li><h3 className="m-0 text-lg font-bold">Simulate</h3><p className="mt-1 text-(--soft)">The pipeline draws {int(data.n)} daily prices with a fixed random seed, checks them for gaps and duplicates, and stores them. No market data is used.</p><a className="link" href={repo(REPO, "pipeline.py")}>See the pipeline</a></li>
            <li><h3 className="m-0 text-lg font-bold">Fit</h3><p className="mt-1 text-(--soft)">Each model learns from the first {int(data.n - 63 * 12)} days. Its settings then stay fixed, so later prices can’t leak in.</p><a className="link" href={repo(REPO, "scripts/export_site_data.py")}>See the test code</a></li>
            <li><h3 className="m-0 text-lg font-bold">Compare</h3><p className="mt-1 text-(--soft)">From 12 dates, each model forecasts the next 63 days. Error is the root mean squared gap to what happened.</p></li>
          </ol>
          <p className="mt-8 max-w-[62ch]">This is a study of method. It says nothing about any real stock, and it isn’t investment advice.</p>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
