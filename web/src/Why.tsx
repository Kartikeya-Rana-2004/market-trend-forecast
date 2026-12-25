import { usePhone } from "./ui/phone";
import { useRef, useState } from "react";
import { ReferenceLine } from "recharts";
import { EvilAreaChart } from "@/components/evilcharts/charts/recharts-area-chart";
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart";
import { EvilLineChart } from "@/components/evilcharts/charts/recharts-line-chart";
import { RangeSlider } from "@/components/motion/range-slider";
import { afterDown, afterUp, chanceBand, data, echoes, lab, luck, moves, N, random } from "./data";
import { Bars, file, flat, Head, int, pct, Read, Section, tip } from "./ui/kit";

const BLUE = "var(--blue)", ORANGE = "var(--orange)";
const EH = 250, ey = (v: number) => 12 + ((0.1 - v) / 0.2) * (EH - 48);
/** Bars can point up or down, so they are drawn directly. */
function Echo() {
  const [on, setOn] = useState<number | null>(null), e = on === null ? null : echoes[on];
  const narrow = usePhone(), EW = narrow ? 350 : 560, bar = narrow ? 9 : 14, ex = (i: number) => 56 + ((i + 0.5) / 20) * (EW - 64);
  return (
    <div>
      <svg viewBox={`0 0 ${EW} ${EH}`} className="block w-full" role="img" aria-label="Match between each day's change and the change one to twenty days before. All are within a few percent of zero." onPointerLeave={() => setOn(null)}>
        <rect x="56" width={EW - 64} y={ey(chanceBand)} height={ey(-chanceBand) - ey(chanceBand)} fill="var(--dark)" opacity="0.1" />
        {[-0.1, -0.05, 0, 0.05, 0.1].map((v) => <g key={v}><line x1="56" x2={EW - 8} y1={ey(v)} y2={ey(v)} stroke={v ? "var(--line)" : "var(--line-strong)"} /><text x="46" y={ey(v) + 5} textAnchor="end" fontSize="15" fill="var(--soft)">{pct(v)}</text></g>)}
        {echoes.map((r, i) => <g key={r.lag} onPointerEnter={() => setOn(i)}><rect x={ex(i) - (EW - 64) / 40} width={(EW - 64) / 20} y="0" height={EH - 36} fill="transparent" /><rect x={ex(i) - bar / 2} width={bar} y={Math.min(ey(0), ey(r.echo))} height={Math.max(1.5, Math.abs(ey(r.echo) - ey(0)))} rx="2" fill={Math.abs(r.echo) > chanceBand ? ORANGE : BLUE} />{(r.lag === 1 || r.lag % (narrow ? 10 : 5) === 0) && <text x={r.lag === 20 ? EW - 2 : ex(i)} y={EH - 10} textAnchor={r.lag === 20 ? "end" : "middle"} fontSize="15" fill="var(--soft)">{r.lag === 1 ? "1 day" : `${r.lag} days`}</text>}</g>)}
      </svg>
      <p className="num m-0 text-(--soft)">{e ? `${e.lag} day${e.lag === 1 ? "" : "s"} before: ${pct(e.echo, 1)}` : "Point at a bar for its figure."}</p>
    </div>
  );
}

export function Why() {
  const [day, setDay] = useState(21);
  const returns = data.returns.counts.map((count, i) => ({ mid: ((data.returns.edges[i] + data.returns.edges[i + 1]) / 2) * 100, count }));
  const loud = echoes.filter((e) => Math.abs(e.echo) > chanceBand).length;
  return (
    <div className="cream"><Section id="why" title="Yesterday says nothing about tomorrow" lead="A forecast needs something that repeats. I looked for it in several ways, and this price has nothing to offer.">
      <div className="grid gap-x-16 gap-y-16 lg:grid-cols-2">
        <div><Head title="Chance of a rise tomorrow" note="Counted over every day in the series." />
          <Bars max={1} rows={[{ name: "After a day it went up", value: afterUp, color: BLUE }, { name: "After a day it went down", value: afterDown, color: ORANGE }]} format={(v) => pct(v, 1)} />
          <Read>Knowing what happened today moves the odds by {Math.abs((afterUp - afterDown) * 100).toFixed(1)} points. That is a gap you would expect from chance over {int(N - 2)} days.</Read></div>
        <div><Head title="Does any past day echo?" note="How closely each day's change matches the change one to twenty days before. Bars inside the shaded strip are what chance alone produces." />
          <Echo />
          <Read>A perfect match would be 100%. {loud === 0 ? "None of the 20 bars leaves the strip." : `${loud} of the 20 bars ${loud === 1 ? "leaves" : "leave"} the strip, and one in twenty is expected to by luck.`}</Read></div>
        <div><Head title="How big the daily moves are" note={`Number of days with each size of change, out of ${int(N - 1)}.`} />
          <EvilBarChart data={returns} config={{ count: { label: "Days", colors: flat(BLUE) } }} barRadius={2} barCategoryGap={2} className="h-64 w-full" animationType="none" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
            <EvilBarChart.Grid strokeDasharray="0" /><EvilBarChart.XAxis dataKey="mid" minTickGap={44} tickFormatter={(v) => (Math.abs(v) < 0.05 ? "0%" : `${v > 0 ? "+" : ""}${Number(v).toFixed(1)}%`)} fontSize={15} /><EvilBarChart.YAxis width={44} fontSize={15} />
            {tip((r) => `About ${r.mid.toFixed(1)}%`, int, { count: "Days" })}<EvilBarChart.Bar dataKey="count" />
          </EvilBarChart>
          <Read>On an average day the price drifts up {pct(data.returns.mean, 2)}, and a typical swing is {pct(data.returns.sd, 1)} either way. The swing is about {Math.round(data.returns.sd / data.returns.mean)} times the size of the drift, so it hides it.</Read></div>
        <div><Head title="How fast certainty runs out" note="Average distance between the price now and the price later." />
          <p className="num mt-0 mb-3 text-[1.4rem] font-semibold tracking-[-0.02em]">After {day} trading day{day > 1 && "s"}, it had moved {pct(moves[day - 1].move, 1)}</p>
          <RangeSlider value={day} onValueChange={setDay} min={1} max={63} step={1} showTicks={false} aria-label="Trading days ahead" formatValueText={(v: number) => `${v} trading days`} />
          <EvilAreaChart data={moves} config={{ move: { label: "Average move", colors: flat(BLUE) } }} className="mt-4 h-48 w-full" chartProps={{ margin: { left: 0, right: 14, top: 8 } }}>
            <EvilAreaChart.Grid strokeDasharray="0" /><EvilAreaChart.XAxis dataKey="day" type="number" domain={[1, 63]} ticks={[1, 21, 42, 63]} tickFormatter={(v) => `Day ${v}`} fontSize={15} /><EvilAreaChart.YAxis width={48} tickFormatter={(v) => pct(v)} fontSize={15} />
            {tip((r) => `${r.day} days later`, (v) => pct(v, 1), { move: "Average move" })}<EvilAreaChart.Area dataKey="move" strokeVariant="solid" strokeWidth={2.5} areaProps={{ isAnimationActive: false } as never} /><ReferenceLine x={day} stroke="var(--ink)" strokeWidth={1.5} />
          </EvilAreaChart></div>
      </div>
    </Section></div>
  );
}

const TOP = 3.4, BAR = lab.plain_bar, FAIR = lab.fair_bar;
export function Luck() {
  const rng = useRef(random(12)), [first] = useState(() => Array.from({ length: 50 }, () => luck(rng.current))), [score, setScore] = useState(first[49]), [seen, setSeen] = useState({ markets: 50, fooled: first.filter((m) => Math.max(...m) > BAR).length });
  const run = (times: number) => {
    let last = score, fooled = 0;
    for (let i = 0; i < times; i++) { last = luck(rng.current); if (Math.max(...last) > BAR) fooled++; }
    setScore(last); setSeen({ markets: seen.markets + times, fooled: seen.fooled + fooled });
  };
  const hits = score.filter((s) => s > BAR).length, best = score.indexOf(Math.max(...score)) + 1;
  const tried = lab.by_rules_tried.map(([rules, share]) => ({ rules, share }));
  return (
    <section id="luck" className="navy">
      <div className="wrap">
        <h2 tabIndex={-1} className="m-0 max-w-[20ch] outline-none">Try enough rules and one will look brilliant</h2>
        <p className="mt-5 mb-0 max-w-[60ch] text-[1.125rem] text-(--soft)">Each bar is a trading rule that follows the last few days. The market is pure noise, so every rule is useless. Anything over the orange line would still pass the usual test and look like a discovery.</p>
        <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <div className="rules" role="img" aria-label={`Scores of ${lab.rules} rules on random data. ${hits} passed the usual bar.`}>
              <hr style={{ bottom: `${((BAR + 2) / (TOP + 2)) * 100}%` }} /><span style={{ bottom: `calc(${((BAR + 2) / (TOP + 2)) * 100}% + .3rem)` }}>Looks like a discovery</span>
              {score.map((s, i) => <i key={i} data-hit={s > BAR || undefined} style={{ height: `${Math.max(2, ((Math.min(TOP, Math.max(-1.95, s)) + 2) / (TOP + 2)) * 100)}%` }} />)}
            </div>
            <div className="mt-2 flex justify-between text-(--soft)"><span>Last day only</span><span>Last {lab.rules} days</span></div>
          </div>
          <div className="grid content-between gap-8">
            <p className="num m-0" aria-live="polite"><span className="block text-[1.4rem] leading-tight font-semibold tracking-[-0.02em]">{hits ? `${hits} useless rule${hits > 1 ? "s" : ""} passed this time` : "No rule passed this time"}</span><span className="mt-2 block text-(--soft)">{hits ? `The best one follows the last ${best === 1 ? "day" : `${best} days`}.` : "Try another market."}</span></p>
            <p className="num m-0"><span className="block text-[clamp(3rem,6vw,4.6rem)] leading-none font-semibold tracking-[-0.05em]">{pct(seen.fooled / seen.markets)}</span><span className="mt-2 block text-(--soft)">of {int(seen.markets)} markets so far had at least one lucky rule</span></p>
            <div className="flex flex-wrap gap-3"><button type="button" className="btn btn-main" onClick={() => run(1)}>New market</button><button type="button" className="btn" onClick={() => run(200)}>Run 200</button></div>
          </div>
        </div>
        <div className="mt-24 grid gap-x-16 gap-y-14 lg:grid-cols-2">
          <div><Head title="The more you try, the more you find" note={`Chance that at least one useless rule passes, over ${int(lab.markets)} random markets.`} />
            <EvilLineChart data={tried} config={{ share: { label: "Fooled", colors: flat("var(--orange-light)") } }} className="h-64 w-full" animationType="none" chartProps={{ margin: { left: 0, right: 32, top: 8 } }}>
              <EvilLineChart.Grid strokeDasharray="0" /><EvilLineChart.XAxis dataKey="rules" type="number" domain={[0, 20]} ticks={[1, 5, 10, 20]} tickFormatter={(v) => `${v} rule${v === 1 ? "" : "s"}`} fontSize={15} /><EvilLineChart.YAxis width={48} domain={[0, 0.25]} ticks={[0, 0.05, 0.1, 0.15, 0.2, 0.25]} tickFormatter={(v) => pct(v)} fontSize={15} />
              {tip((r) => `${r.rules} rule${r.rules === 1 ? "" : "s"} tried`, (v) => pct(v, 1), { share: "Fooled" })}<EvilLineChart.Line dataKey="share" strokeWidth={2.5}><EvilLineChart.Dot /></EvilLineChart.Line><ReferenceLine y={0.05} stroke="var(--ink)" strokeDasharray="4 4" />
            </EvilLineChart>
            <Read>One rule chosen in advance fools you {pct(lab.noise.one_planned_rule_looks_good)} of the time. The best of 20 does it {pct(lab.noise.best_of_20_looks_good)} of the time. Raising the bar from {BAR.toFixed(2)} to {FAIR.toFixed(2)} brings that back to {pct(lab.noise.best_of_20_passes_fair_bar)}, the dashed line.</Read></div>
          <div><Head title="What the fair test can still find" note="I hid a real pattern in other made-up markets and counted how often the stricter test found it." />
            <EvilBarChart data={lab.found.map(([p, f]) => ({ p: `${Math.round(p * 100)}%`, f }))} config={{ f: { label: "Found", colors: flat("var(--blue-light)") } }} barRadius={3} barCategoryGap={10} className="h-64 w-full" animationType="none" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
              <EvilBarChart.Grid strokeDasharray="0" /><EvilBarChart.XAxis dataKey="p" interval={0} fontSize={15} /><EvilBarChart.YAxis width={52} domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(v) => pct(v)} fontSize={15} />
              {tip((r) => `${r.p} of each move carries over`, (v) => pct(v, 1), { f: "Found" })}<EvilBarChart.Bar dataKey="f" />
            </EvilBarChart>
            <Read>Left to right is how much of today&rsquo;s move carries into tomorrow. A weak pattern of 10% was found only {pct(lab.found[2][1])} of the time with a year of test days. A strong one of 40% was found {pct(lab.found[7][1])} of the time.</Read></div>
        </div>
      </div>
    </section>
  );
}

export function Leak() {
  const { shuffled, in_time_order } = lab.leaky_split;
  return (
    <Section title="Shuffling the days makes a bad model look good" lead="A common mistake is to pick test days at random. The model then gets to see the day before and the day after each one, which nobody has when they forecast.">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Bars rows={[{ name: "Test days picked at random", value: shuffled, color: ORANGE }, { name: "Guessing the same price as yesterday", value: 1, color: "var(--line-strong)" }, { name: "Test days kept in time order", value: in_time_order, color: BLUE }]} format={(v) => (v === 1 ? "The baseline" : v < 1 ? `${pct(1 - v)} smaller misses` : `${pct(v - 1)} bigger misses`)} />
        <Read>The bars show the size of the misses, so shorter is better. The same idea goes from beating the simple guess to losing to it once the days are kept in order. All the forecasts on this page were tested in time order.</Read>
      </div>
    </Section>
  );
}

const STEPS = [
  ["Make a price", <>A script draws {int(N)} daily prices from random moves, with a fixed seed so the result is the same every time. It also checks them for gaps and repeats. <a className="link" href={file("pipeline.py")}>Pipeline</a>.</>],
  ["Fit the models", <>Each of the 21 models learns from the first {int(N - 756)} days, and its settings are then frozen. <a className="link" href={file("scripts/export_site_data.py")}>Model code</a>.</>],
  ["Test on 12 dates", <>From each date the models forecast the next 63 trading days, about three months. The miss is the gap between the forecast and what happened.</>],
  ["Test the test", <>A second script makes thousands of markets where I know the right answer, and checks whether the method finds it. <a className="link" href={file("lab.py")}>Lab code</a>.</>],
] as const;
export function Method() {
  return (
    <Section id="method" title="How the test works">
      <ol className="steps">{STEPS.map(([t, d]) => <li key={t}><h3 className="m-0">{t}</h3><p className="m-0 text-(--soft)">{d}</p></li>)}</ol>
      <Read>No real market data is used anywhere, so this says nothing about any actual share and isn&rsquo;t investment advice. Real prices also behave in ways this one doesn&rsquo;t, such as calm and stormy periods.</Read>
    </Section>
  );
}
