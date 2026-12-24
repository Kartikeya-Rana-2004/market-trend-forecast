# Forecasting a random walk with ARIMA

Tests 20 forecasting models on a simulated share price to see if any beats a simple guess. None clearly does, which is the right answer for a random walk.

**[Try the models](https://kartikeya-rana-2004.github.io/market-trend-forecast/)**

## The data is simulated

`pipeline.py` makes 2,520 daily prices from random returns with a fixed seed. The file is labelled `SPY`, but it holds no real market data.

That makes it a useful test. Past changes in a random walk say nothing about the next one, so a big improvement would point to a mistake.

## Results

- The price isn't stationary (ADF p = 0.911). Its daily change is (ADF statistic −26.14).
- By AIC, ARIMA(1,1,2) ties with the plain random walk to within 0.1.
- "Tomorrow equals today" misses by more the further ahead it looks. Its RMSE is 45.0 at 5 days, 80.5 at 21 days and 153.4 at 63 days.

## Files

| Path | Contents |
| :--- | :--- |
| `pipeline.py` | Simulates prices, checks them and adds features, in bronze, silver and gold steps |
| `forecast_engine.py` | A simplified Dickey-Fuller test and error measures |
| `scripts/export_site_data.py` | Fits the ARIMA models and runs the tests with statsmodels |
| `web/` | Page source |

## Run it

```bash
pip install -r requirements.txt
python pipeline.py
python forecast_engine.py
```

## Rebuild the page

`index.html` is one self-contained file built from `web/`. Edit the source in `web/src`, not `index.html`.

```bash
python scripts/export_site_data.py   # recalculates the page's data
cd web
npm install
npm run build     # writes ../index.html
```

Third-party components and fonts are listed in [web/THIRD_PARTY.md](web/THIRD_PARTY.md).

## Author

Kartikeya Rana, Applied Data Science at Penn State (graduating December 2026)

[Portfolio](https://kartikeya-rana-2004.github.io/engineering-portfolio/) · [LinkedIn](https://linkedin.com/in/kartikeyarana2004) · [GitHub](https://github.com/Kartikeya-Rana-2004) · [kartikeyarana2004@gmail.com](mailto:kartikeyarana2004@gmail.com)
