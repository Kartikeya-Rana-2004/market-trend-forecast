import { useMemo, useState } from "react";
import { N, prices, random, upAfter } from "./data";
import { pct } from "./ui/kit";

const SEEN = 60, WEEK = 5, ROUNDS = 10;
const W = 720, H = 300;

/** Ten rounds of guessing where the price goes next, on stretches of the same series. */
export function Play() {
  const [game, setGame] = useState(1), [round, setRound] = useState(0), [score, setScore] = useState<boolean[]>([]), [guess, setGuess] = useState<"up" | "down" | null>(null);
  const starts = useMemo(() => { const r = random(game * 97); return Array.from({ length: ROUNDS }, () => Math.floor(r() * (N - SEEN - WEEK))); }, [game]);
  const part = prices.slice(starts[round], starts[round] + SEEN + WEEK), now = part[SEEN - 1], then = part[SEEN + WEEK - 1], up = then > now;
  const lo = Math.min(...part), hi = Math.max(...part), pad = (hi - lo) * 0.12;
  const x = (i: number) => 8 + (i / (SEEN + WEEK - 1)) * (W - 16), y = (v: number) => H - 10 - ((v - lo + pad) / (hi - lo + pad * 2)) * (H - 20);
  const path = (from: number, to: number) => part.slice(from, to).map((v, i) => `${i ? "L" : "M"}${x(from + i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const right = score.filter(Boolean).length, over = score.length === ROUNDS, upCount = starts.slice(0, score.length).filter((s) => prices[s + SEEN + WEEK - 1] > prices[s + SEEN - 1]).length;
  const answer = (g: "up" | "down") => { setGuess(g); setScore([...score, (g === "up") === up]); };
  const move = Math.abs(then / now - 1);

  return (
    <section id="play" className="play">
      <div className="wrap grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div>
          <h2 tabIndex={-1} className="m-0 outline-none">Can you beat it?</h2>
          <p className="mt-4 mb-0 max-w-[44ch] text-[1.125rem]">Here are {SEEN} days of the price. Will it be higher or lower a week from the last one? You get {ROUNDS} rounds.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {guess === null ? <><button type="button" className="btn btn-main" onClick={() => answer("up")}>Higher</button><button type="button" className="btn btn-main" onClick={() => answer("down")}>Lower</button></>
              : over ? <button type="button" className="btn btn-main" onClick={() => { setGame(game + 1); setRound(0); setScore([]); setGuess(null); }}>Play again</button>
              : <button type="button" className="btn btn-main" onClick={() => { setRound(round + 1); setGuess(null); }}>Next round</button>}
          </div>
          <div aria-live="polite" className="num mt-6 min-h-[7.5rem]">
            {guess && <p className="m-0 text-[1.125rem]"><b>{score[score.length - 1] ? "Right." : "Wrong."}</b> It ended the week {pct(move, 1)} {up ? "higher" : "lower"}.</p>}
            {over && <p className="mt-2 mb-0 max-w-[44ch]">You got {right} of {ROUNDS}. Saying "higher" every time would have got {upCount}. Over the whole series the price was higher a week later {pct(upAfter(WEEK))} of the time, because it drifts up a little.</p>}
          </div>
        </div>
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={guess ? `The price ended the week ${up ? "higher" : "lower"}` : `${SEEN} days of the price, with the next week hidden`}>
            <rect x={x(SEEN - 1)} y="0" width={W - x(SEEN - 1)} height={H} fill="var(--white)" opacity="0.5" />
            <line x1={x(SEEN - 1)} x2={W} y1={y(now)} y2={y(now)} stroke="var(--navy)" strokeWidth="1.5" strokeDasharray="4 5" />
            <path d={path(0, SEEN)} fill="none" stroke="var(--navy)" strokeWidth="3" strokeLinejoin="round" />
            {guess && <path d={path(SEEN - 1, SEEN + WEEK)} pathLength={1} className="reveal" fill="none" stroke={up ? "var(--blue)" : "var(--orange)"} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />}
            <circle cx={x(SEEN - 1)} cy={y(now)} r="6" fill="var(--navy)" />
          </svg>
          <ol className="rounds" aria-label={`Round ${round + 1} of ${ROUNDS}`}>{Array.from({ length: ROUNDS }, (_, i) => <li key={i} data-now={i === round || undefined} data-done={i < score.length ? (score[i] ? "yes" : "no") : undefined}>{i < score.length ? (score[i] ? "✓" : "✕") : i + 1}</li>)}</ol>
        </div>
      </div>
    </section>
  );
}
