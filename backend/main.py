from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
import os
from dotenv import load_dotenv

from data import fetch_prices, compute_returns
from optimizer import optimize_portfolio, build_efficient_frontier
from risk import compute_risk
import yfinance as yf

load_dotenv()


def get_cors_origins() -> list[str]:
    """Read an explicit comma-separated allowlist of frontend origins."""
    configured_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")
    origins = [origin.strip() for origin in configured_origins.split(",") if origin.strip()]
    if not origins:
        raise RuntimeError("CORS_ORIGINS must contain at least one allowed origin.")
    return origins


app = FastAPI(
    title="Aureus API",
    description="AI-powered portfolio optimization and risk analytics",
    version="1.0.0",
)

# Keep the browser allowlist explicit in every environment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)


class OptimizeRequest(BaseModel):
    tickers: list[str]
    risk_level: str  # "low", "medium", "high"

    @field_validator("tickers")
    @classmethod
    def validate_tickers(cls, v):
        if len(v) < 2:
            raise ValueError("Please enter at least 2 tickers to build a portfolio.")
        if len(v) > 15:
            raise ValueError("Maximum 15 tickers allowed.")
        cleaned = [t.strip().upper() for t in v]
        for t in cleaned:
            if not all(c.isalnum() or c in "-." for c in t) or len(t) > 6:
                raise ValueError(f"'{t}' does not look like a valid stock ticker.")
        return cleaned

    @field_validator("risk_level")
    @classmethod
    def validate_risk(cls, v):
        if v not in ("low", "medium", "high"):
            raise ValueError("risk_level must be 'low', 'medium', or 'high'.")
        return v


@app.get("/health")
def health():
    return {"status": "ok", "service": "aureus-api"}


@app.get("/stock-history/{ticker}")
def stock_history(ticker: str, period: str = "1y"):
    valid_periods = {"1mo", "6mo", "1y", "3y", "5y"}
    if period not in valid_periods:
        raise HTTPException(status_code=422, detail=f"Period must be one of {valid_periods}")

    ticker = ticker.upper().strip()
    if not all(c.isalnum() or c in "-." for c in ticker) or len(ticker) > 6:
        raise HTTPException(status_code=422, detail="Invalid ticker symbol.")

    try:
        t = yf.Ticker(ticker)
        hist = t.history(period=period, auto_adjust=True)

        if hist.empty:
            raise HTTPException(status_code=404, detail=f"No data found for {ticker}.")

        info = t.fast_info
        current_price = round(float(info.last_price), 2) if hasattr(info, "last_price") else None
        year_high = round(float(info.year_high), 2) if hasattr(info, "year_high") else None
        year_low = round(float(info.year_low), 2) if hasattr(info, "year_low") else None

        start_price = float(hist["Close"].iloc[0])
        end_price = float(hist["Close"].iloc[-1])
        total_return = round((end_price - start_price) / start_price * 100, 2)

        prices = [
            {"date": str(date.date()), "price": round(float(price), 2)}
            for date, price in hist["Close"].items()
        ]

        return {
            "ticker": ticker,
            "period": period,
            "prices": prices,
            "stats": {
                "current_price": current_price,
                "year_high": year_high,
                "year_low": year_low,
                "total_return": total_return,
            },
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not fetch data for {ticker}: {str(e)}")


@app.post("/optimize")
def optimize(req: OptimizeRequest):
    try:
        prices = fetch_prices(req.tickers)
        returns = compute_returns(prices)
        result = optimize_portfolio(returns)
        frontier = build_efficient_frontier(returns)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")

    try:
        risk = compute_risk(returns, result.weights)
    except Exception:
        risk = None

    return {
        "tickers": req.tickers,
        "weights": result.weights,
        "metrics": {
            "expected_annual_return": result.expected_annual_return,
            "annual_volatility": result.annual_volatility,
            "sharpe_ratio": result.sharpe_ratio,
            "sortino_ratio": result.sortino_ratio,
        },
        "efficient_frontier": frontier,
        "risk": {
            "var_95_historical": risk.var_95_historical,
            "var_99_historical": risk.var_99_historical,
            "var_95_parametric": risk.var_95_parametric,
            "var_99_parametric": risk.var_99_parametric,
            "expected_shortfall_95": risk.expected_shortfall_95,
            "expected_shortfall_99": risk.expected_shortfall_99,
            "max_drawdown": risk.max_drawdown,
            "risk_contribution": risk.risk_contribution,
            "correlation_matrix": risk.correlation_matrix,
        } if risk else None,
    }
