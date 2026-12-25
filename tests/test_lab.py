import unittest
import numpy as np
from lab import PLAIN_BAR, fair_bar, fair_bars, leaky_split, markets, scores


class LabTests(unittest.TestCase):
    def test_same_seed_same_markets(self):
        np.testing.assert_array_equal(markets(3, 5), markets(3, 5))

    def test_pattern_has_the_strength_asked_for(self):
        for wanted in (0.0, 0.3):
            r = markets(60, 1, wanted)
            self.assertAlmostEqual(float(np.mean([np.corrcoef(x[1:], x[:-1])[0, 1] for x in r])), wanted, delta=0.02)

    def test_scores_match_a_slow_plain_version(self):
        r = markets(1, 9)
        lag, test = 3, 250
        rows = [(np.mean(r[0, t - lag:t]), r[0, t]) for t in range(lag, r.shape[1])]
        past, held = rows[:-test], rows[-test:]
        w = sum(s * y for s, y in past) / sum(s * s for s, _ in past)
        gain = np.array([y * y - (y - w * s) ** 2 for s, y in held])
        self.assertAlmostEqual(scores(r)[0, lag - 1], gain.mean() / (gain.std(ddof=1) / test ** 0.5), places=9)

    def test_trying_more_rules_fools_the_plain_bar_but_not_the_fair_one(self):
        s, bar = scores(markets(1500, 4)), fair_bar(runs=1500)
        self.assertGreater((s.max(1) > PLAIN_BAR).mean(), 2 * (s[:, 0] > PLAIN_BAR).mean())
        self.assertAlmostEqual((s.max(1) > bar).mean(), 0.05, delta=0.025)

    def test_the_bar_rises_with_every_rule_tried(self):
        bars = fair_bars(runs=800)
        self.assertEqual(bars, sorted(bars))
        self.assertAlmostEqual(bars[-1], fair_bar(runs=800), places=3)

    def test_stronger_patterns_are_found_more_often(self):
        bar = fair_bar(runs=1500)
        weak, strong = ((scores(markets(400, 6, p)).max(1) > bar).mean() for p in (0.1, 0.4))
        self.assertLess(weak, 0.3)  # a year of days is too short to see a weak pattern
        self.assertGreater(strong, 0.75)

    def test_a_shuffled_split_looks_better_than_it_is(self):
        out = leaky_split(count=30)
        self.assertLess(out["shuffled"], 0.85)
        self.assertGreater(out["in_time_order"], 1)


if __name__ == "__main__":
    unittest.main()
