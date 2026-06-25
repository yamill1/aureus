# Aureus

**AI-powered portfolio optimization and risk analytics platform.**

Named after the gold coin of the Roman Empire, and inspired by Marcus Aurelius and Stoic philosophy: the practice of preparing calmly for what could go wrong — which is exactly what risk analytics does.

---

## What It Does

Aureus takes a list of stock tickers and a risk preference, then answers two questions every investor cares about:

1. **"Given these stocks, how much of each should I hold?"** — Solved using mean-variance optimization (Markowitz, 1952), the same mathematical framework used by professional portfolio managers.

2. **"If things go wrong, how much could I lose?"** — Answered in Phase 2 using Value at Risk, Expected Shortfall, Monte Carlo simulation, and historical crisis stress tests.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI |
| Optimization | CVXPY (convex optimization), NumPy, pandas |
| Price Data | yfinance (real Yahoo Finance data, no API key needed) |
| ML (Phase 5) | XGBoost, scikit-learn |
| Frontend | React, Vite, Plotly |
| Hosting | Vercel (frontend) + Render (backend) |

---

## Finance Concepts Demonstrated

- **Mean-Variance Optimization** — Harry Markowitz's Nobel Prize-winning framework for finding the portfolio that maximizes return per unit of risk
- **Sharpe Ratio** — Return above the risk-free rate divided by volatility; the standard measure of risk-adjusted performance
- **Sortino Ratio** — Like Sharpe but only penalizes downside volatility, not upside swings
- **Efficient Frontier** — The curve showing every optimal risk/return combination possible with a given set of assets
- **Value at Risk (Phase 2)** — The maximum loss expected at a given confidence level over a given time horizon
- **Expected Shortfall (Phase 2)** — The average loss in the worst-case scenarios beyond VaR
- **Monte Carlo Simulation (Phase 2)** — Probabilistic modeling of thousands of future portfolio paths

---

## Running Locally

**Supported runtimes:** Python 3.12 and Node.js `^20.19.0 || >=22.12.0`

Apple's system Python may be older than the version Aureus supports. Check your
runtime versions before installing dependencies:

```bash
python3.12 --version
node --version
```

### Backend

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload
```

Backend runs at `http://localhost:8000`. Verify setup at
`http://localhost:8000/health`, then visit `http://localhost:8000/docs` for the
interactive API explorer.

`CORS_ORIGINS` is a comma-separated allowlist in `backend/.env`. The local
default permits `http://localhost:5173`; production origins must be added
explicitly.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`. Vite is configured to fail clearly
instead of silently selecting another port when `5173` is already occupied.

---

## Project Roadmap

| Phase | Features | Status |
|---|---|---|
| 1 | Portfolio optimizer, Sharpe/Sortino, efficient frontier, live data | Complete |
| 2 | VaR, Expected Shortfall, max drawdown, correlation heatmap | Planned |
| 3 | Monte Carlo simulation, stress tests (2008, COVID) | Planned |
| 4 | Backtest vs S&P 500 benchmark | Planned |
| 5 | XGBoost return forecasting, Postgres caching, full polish | Planned |

---

## Author

Built by Yamill — [GitHub](https://github.com/yamill1)
