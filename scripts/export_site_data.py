"""Fit and backtest ARIMA on the pipeline's simulated series, then export it.

The bronze step in pipeline.py generates a seeded random walk; it does not
download market prices. The page therefore shows a simulation, and every
statistic here is computed from it. Run from the repo root:
    python scripts/export_site_data.py
"""
import json
import sys
import tempfile
import warnings
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
HORIZONS = [5, 21, 63]
ORIGINS = 12
MAX_H = max(HORIZONS)


def simulated_close():
    from pipeline import MedallionDataPipeline
    with tempfile.TemporaryDirectory() as tmp:
        path = MedallionDataPipeline(tmp).ingest_bronze("SIM")
        return pd.read_json(path)["close"].to_numpy(float)


def fit(order_and_y):
    from statsmodels.tsa.arima.model import ARIMA
    warnings.filterwarnings("ignore")
    (p, d, q), y = order_and_y
    trend = "t" if d == 1 else "c"
    origins = [len(y) - MAX_H * (k + 1) for k in range(ORIGINS)][::-1]
    base = ARIMA(y[:origins[0]], order=(p, d, q), trend=trend).fit()
    err = {h: [] for h in HORIZONS}
    hits = 0
    for o in origins:  # parameters stay frozen at the first origin; only the state is updated
        path = base.apply(y[:o]).get_forecast(MAX_H)
        mean, ci = np.exp(path.predicted_mean), np.exp(path.conf_int(alpha=0.05))
        actual = np.exp(y[o:o + MAX_H])
        for h in HORIZONS:
            err[h].append(mean[h - 1] - actual[h - 1])
        hits += int(((actual >= ci[:, 0]) & (actual <= ci[:, 1])).sum())
    full = ARIMA(y, order=(p, d, q), trend=trend).fit()
    from statsmodels.stats.diagnostic import acorr_ljungbox
    lb = acorr_ljungbox(full.resid[2:], lags=[20], model_df=p + q)["lb_pvalue"].iloc[0]
    f = full.get_forecast(MAX_H)
    ci = f.conf_int(alpha=0.05)
    return {"order": [p, d, q], "aic": round(float(full.aic), 1), "ljungBox": round(float(lb), 3),
            "rmse": {h: round(float(np.sqrt(np.mean(np.square(e)))), 2) for h, e in err.items()},
            "coverage95": round(hits / (ORIGINS * MAX_H), 3),
            "mean": np.exp(f.predicted_mean).round(2).tolist(),
            "lo": np.exp(ci[:, 0]).round(2).tolist(), "hi": np.exp(ci[:, 1]).round(2).tolist()}


def main():
    from statsmodels.tsa.stattools import adfuller
    close = simulated_close()
    y = np.log(close)
    orders = [(p, d, q) for d in (0, 1) for p in range(4) for q in range(3) if not (d == 0 and p == 0)]
    with ProcessPoolExecutor(max_workers=6) as pool:
        models = list(pool.map(fit, [(o, y) for o in orders]))
    origins = [len(y) - MAX_H * (k + 1) for k in range(ORIGINS)][::-1]
    drift = (y[origins[0] - 1] - y[0]) / (origins[0] - 1)
    naive = {}
    for name, step in (("last", 0.0), ("drift", drift)):
        naive[name] = {h: round(float(np.sqrt(np.mean([(np.exp(y[o - 1] + step * h) - close[o + h - 1]) ** 2 for o in origins]))), 2) for h in HORIZONS}
    adf = {}
    for name, series in (("level", y), ("diff", np.diff(y))):
        r = adfuller(series, autolag="AIC")
        adf[name] = {"stat": round(float(r[0]), 3), "p": float(f"{r[1]:.3g}"), "crit5": round(float(r[4]["5%"]), 3)}
    ret = np.diff(y)
    hist, edges = np.histogram(ret, bins=41)
    out = {"n": len(close), "horizons": HORIZONS, "origins": ORIGINS, "history": close.round(2).tolist(), "adf": adf, "naive": naive, "models": models,
           "returns": {"counts": hist.tolist(), "edges": edges.round(5).tolist(), "mean": float(ret.mean()), "sd": float(ret.std())}}
    (ROOT / "web" / "src" / "data" / "forecast.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf8")
    print("adf", adf, "naive", naive)
    for m in sorted(models, key=lambda m: m["aic"]):
        print(m["order"], m["aic"], m["rmse"], "cov", m["coverage95"], "LB", m["ljungBox"])


if __name__ == "__main__":
    main()
