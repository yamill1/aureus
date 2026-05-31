import numpy as np
import pandas as pd
from scipy import stats
from dataclasses import dataclass


TRADING_DAYS = 252


@dataclass
class RiskResult:
    var_95_historical: float
    var_99_historical: float
    var_95_parametric: float
    var_99_parametric: float
    expected_shortfall_95: float
    expected_shortfall_99: float
    max_drawdown: float
    risk_contribution: dict[str, float]
    correlation_matrix: dict


def compute_portfolio_returns(returns: pd.DataFrame, weights: dict[str, float]) -> np.ndarray:
    tickers = list(weights.keys())
    w = np.array([weights[t] for t in tickers])
    return returns[tickers].values @ w


def var_historical(portfolio_returns: np.ndarray, confidence: float) -> float:
    return float(np.percentile(portfolio_returns, (1 - confidence) * 100))


def var_parametric(portfolio_returns: np.ndarray, confidence: float) -> float:
    mu = portfolio_returns.mean()
    sigma = portfolio_returns.std()
    return float(stats.norm.ppf(1 - confidence, mu, sigma))


def expected_shortfall(portfolio_returns: np.ndarray, confidence: float) -> float:
    var = var_historical(portfolio_returns, confidence)
    tail = portfolio_returns[portfolio_returns <= var]
    return float(tail.mean()) if len(tail) > 0 else var


def max_drawdown(portfolio_returns: np.ndarray) -> float:
    cumulative = (1 + portfolio_returns).cumprod()
    rolling_max = np.maximum.accumulate(cumulative)
    drawdown = (cumulative - rolling_max) / rolling_max
    return float(drawdown.min())


def risk_contribution(weights: dict[str, float], returns: pd.DataFrame) -> dict[str, float]:
    tickers = list(weights.keys())
    w = np.array([weights[t] for t in tickers])
    sigma = returns[tickers].cov().values * TRADING_DAYS
    port_vol = float(np.sqrt(w @ sigma @ w))
    if port_vol == 0:
        return {t: 0.0 for t in tickers}
    marginal = sigma @ w
    contribution = w * marginal / port_vol
    total = contribution.sum()
    return {t: round(float(c / total), 4) for t, c in zip(tickers, contribution)}


def correlation_matrix(returns: pd.DataFrame) -> dict:
    corr = returns.corr().round(3)
    return {
        "tickers": list(corr.columns),
        "matrix": corr.values.tolist(),
    }


def compute_risk(returns: pd.DataFrame, weights: dict[str, float]) -> RiskResult:
    port_returns = compute_portfolio_returns(returns, weights)

    return RiskResult(
        var_95_historical=var_historical(port_returns, 0.95),
        var_99_historical=var_historical(port_returns, 0.99),
        var_95_parametric=var_parametric(port_returns, 0.95),
        var_99_parametric=var_parametric(port_returns, 0.99),
        expected_shortfall_95=expected_shortfall(port_returns, 0.95),
        expected_shortfall_99=expected_shortfall(port_returns, 0.99),
        max_drawdown=max_drawdown(port_returns),
        risk_contribution=risk_contribution(weights, returns),
        correlation_matrix=correlation_matrix(returns[list(weights.keys())]),
    )
