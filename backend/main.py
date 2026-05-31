from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
import os
from dotenv import load_dotenv

from data import fetch_prices, compute_returns
from optimizer import optimize_portfolio, build_efficient_frontier
from risk import compute_risk

load_dotenv()

app = FastAPI(
    title="Aureus API",
    description="AI-powered portfolio optimization and risk analytics",
    version="1.0.0",
)

# Allow the React frontend to talk to this backend during local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://aureus.vercel.app"],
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
