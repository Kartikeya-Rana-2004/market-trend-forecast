"""How easily does a forecast test fool you, and what could it actually detect?

Everything here runs on made-up markets whose true predictability is known, so the
answer to "did the test get it right?" is known too.

  best of many   try 20 rules on pure noise and keep the best one
  power          hide a real pattern of known strength and see how often it is found
  leaky split    score a model on days that sit between its training days
"""
import json
from pathlib import Path
import numpy as np

DAYS, TEST_DAYS, RULES, DAILY_SWING = 1000, 250, 20, 0.012
PLAIN_BAR = 1.645  # the usual 5% bar for one planned test


def markets(count, seed, pattern=0.0, days=DAYS):
    """Daily returns, one market per row. pattern is how much of today's move carries into tomorrow."""
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 1, (count, days + 50))
    out = np.empty_like(noise)
    out[:, 0] = noise[:, 0]
    for t in range(1, noise.shape[1]):
        out[:, t] = pattern * out[:, t - 1] + noise[:, t]
    return out[:, 50:] * DAILY_SWING


def scores(returns, rules=RULES, test_days=TEST_DAYS):
    """A t-score per market and rule: is "follow the last L days" better than guessing no change?

    Rule L predicts tomorrow from the average of the last L returns. Its one coefficient is
    learned before the test period starts, so nothing from the test leaks in.
    """
    sums = np.concatenate([np.zeros((len(returns), 1)), np.cumsum(returns, axis=1)], axis=1)
    out = np.empty((len(returns), rules))
    for lag in range(1, rules + 1):
        signal = (sums[:, lag:-1] - sums[:, :-lag - 1]) / lag
        target = returns[:, lag:]
        past, test = slice(None, -test_days), slice(-test_days, None)
        weight = (signal[:, past] * target[:, past]).sum(1) / (signal[:, past] ** 2).sum(1)
        guess = weight[:, None] * signal[:, test]
        gain = target[:, test] ** 2 - (target[:, test] - guess) ** 2
        out[:, lag - 1] = gain.mean(1) / (gain.std(1, ddof=1) / np.sqrt(test_days))
    return out


def fair_bar(rules=RULES, test_days=TEST_DAYS, seed=1, runs=4000):
    """The score the best rule beats only 5% of the time when there is nothing to find."""
    return float(np.quantile(scores(markets(runs, seed), rules, test_days).max(1), 0.95))


def fair_bars(rules=RULES, seed=1, runs=4000):
    """The fair bar for every number of rules tried, from 1 up."""
    table = scores(markets(runs, seed), rules)
    return [round(float(np.quantile(table[:, :k].max(1), 0.95)), 3) for k in range(1, rules + 1)]


def leaky_split(seed=3, count=200, days=DAYS):
    """Predict a price from the closest training days, scored two ways. Below 1 beats "same as yesterday"."""
    rng, shuffled, forward = np.random.default_rng(seed), [], []
    for returns in markets(count, seed, days=days):
        price = np.cumsum(returns)
        held = np.sort(rng.choice(np.arange(1, days - 1), days // 5, replace=False))
        train = np.setdiff1d(np.arange(days), held)
        filled = np.interp(held, train, price[train])
        shuffled.append(np.sqrt(np.mean((price[held] - filled) ** 2)) / np.sqrt(np.mean((price[held] - price[held - 1]) ** 2)))
        slope = np.array([np.polyfit(np.arange(5), price[t - 5:t], 1) @ [5, 1] for t in range(days - days // 5, days)])
        real = price[-(days // 5):]
        forward.append(np.sqrt(np.mean((real - slope) ** 2)) / np.sqrt(np.mean((real - price[-(days // 5) - 1:-1]) ** 2)))
    return {"shuffled": round(float(np.mean(shuffled)), 3), "in_time_order": round(float(np.mean(forward)), 3)}


def main():
    count, bar = 4000, fair_bar()
    noise = scores(markets(count, 2))
    report = {"markets": count, "days": DAYS, "test_days": TEST_DAYS, "rules": RULES, "plain_bar": PLAIN_BAR, "fair_bar": round(bar, 3), "fair_bars": fair_bars(),
              "noise": {"one_planned_rule_looks_good": round(float((noise[:, 0] > PLAIN_BAR).mean()), 4),
                        "best_of_20_looks_good": round(float((noise.max(1) > PLAIN_BAR).mean()), 4),
                        "best_of_20_passes_fair_bar": round(float((noise.max(1) > bar).mean()), 4)},
              "by_rules_tried": [[k, round(float((noise[:, :k].max(1) > PLAIN_BAR).mean()), 4)] for k in (1, 2, 5, 10, 20)],
              "found": [[p, round(float((scores(markets(1000, 10 + i, p)).max(1) > bar).mean()), 3)] for i, p in enumerate((0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4))],
              "leaky_split": leaky_split()}
    path = Path(__file__).parent / "evidence" / "lab.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
