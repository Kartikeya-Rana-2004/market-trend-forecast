import lab from "../../evidence/lab.json";
import data from "./data/forecast.json";

export { data, lab };
export const prices = data.history, N = prices.length;
export const changes = prices.slice(1).map((p, i) => Math.log(p / prices[i]));
export type Model = (typeof data.models)[number];
export const key = (o: number[]) => o.join(",");
export const isWalk = (m: Model) => key(m.order) === "0,1,0";
export const others = data.models.filter((m) => !isWalk(m));
export const walk = data.models.find(isWalk)!;
export const at = (m: Record<string, number>, h: number | string) => m[String(h)];
/** How a model's error compares with guessing that the price stays put. Below 0 is better. */
export const gap = (m: Model, h: number | string) => at(m.rmse, h) / at(data.naive.last, h) - 1;
export const HORIZONS = [{ value: "5", label: "1 week" }, { value: "21", label: "1 month" }, { value: "63", label: "3 months" }];

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
/** Average size of the move after h days, from every starting day in the series. */
export const moves = Array.from({ length: 63 }, (_, i) => {
  const h = i + 1, v = prices.slice(0, N - h).map((p, t) => Math.abs(prices[t + h] / p - 1));
  return { day: h, move: mean(v) };
});
export const upAfter = (h: number) => mean(prices.slice(0, N - h).map((p, t) => (prices[t + h] > p ? 1 : 0)));

const ups = changes.map((c) => c > 0), next = (was: boolean) => { const v = ups.slice(1).filter((_, i) => ups[i] === was); return v.filter(Boolean).length / v.length; };
export const afterUp = next(true), afterDown = next(false);

/** How much each day's change resembles the change a given number of days before. */
const m = mean(changes), total = changes.reduce((s, c) => s + (c - m) ** 2, 0);
export const echoes = Array.from({ length: 20 }, (_, i) => {
  const lag = i + 1;
  let s = 0;
  for (let t = lag; t < changes.length; t++) s += (changes[t] - m) * (changes[t - lag] - m);
  return { lag, echo: s / total };
});
export const chanceBand = 1.96 / Math.sqrt(changes.length);

export function random(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const normal = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/** The same scoring as scores() in lab.py: is "follow the last L days" better than guessing no change? */
export function luck(r: () => number) {
  const { days, test_days, rules } = lab, ret = Array.from({ length: days }, () => normal(r) * 0.012), sum = [0];
  for (const x of ret) sum.push(sum[sum.length - 1] + x);
  return Array.from({ length: rules }, (_, i) => {
    const lag = i + 1, signal: number[] = [], target: number[] = [];
    for (let t = lag; t < days; t++) { signal.push((sum[t] - sum[t - lag]) / lag); target.push(ret[t]); }
    const cut = target.length - test_days;
    let a = 0, b = 0;
    for (let t = 0; t < cut; t++) { a += signal[t] * target[t]; b += signal[t] ** 2; }
    const w = a / b, gain = target.slice(cut).map((y, t) => y * y - (y - w * signal[cut + t]) ** 2), g = mean(gain);
    const sd = Math.sqrt(gain.reduce((s, x) => s + (x - g) ** 2, 0) / (test_days - 1));
    return g / (sd / Math.sqrt(test_days));
  });
}
