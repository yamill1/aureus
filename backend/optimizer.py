import numpy as np
import pandas as pd
import cvxpy as cp
from dataclasses import dataclass


TRADING_DAYS = 252
RISK_FREE_RATE = 0.05  # approximate current US risk-free rate (10-yr Treasury)


@dataclass
class OptimizationResult:
    weights: dict[str, float]
    expected_annual_return: float
    annual_volatility: float
    sharpe_ratio: float
    sortino_ratio: float


def optimize_portfolio(returns: pd.DataFrame) -> OptimizationResult:
    """
    Run mean-variance optimization to find the maximum Sharpe ratio portfolio.

    We solve for the portfolio weights that maximize:
        (expected return - risk_free_rate) / portfolio_volatility

    subject to:
        - all weights >= 0 (no short selling)
        - weights sum to 1 (fully invested)
    """
    tickers = list(returns.columns)
    n = len(tickers)

    # Annualize mean returns and covariance matrix
    mu = returns.mean().values * TRADING_DAYS
    sigma = returns.cov().values * TRADING_DAYS

    # CVXPY variables — w is the weight vector we are solving for
    w = cp.Variable(n)

    # Portfolio return and variance as CVXPY expressions
    port_return = mu @ w
    port_variance = cp.quad_form(w, sigma)

    # We maximize the Sharpe ratio by minimizing variance for a target return.
    # Standard approach: maximize (mu - rf)^T w / sqrt(w^T Sigma w)
    # Equivalent tractable form: minimize variance, parametrize by return target
    # We use the classic Sharpe-maximizing reformulation via auxiliary variable y
    # where y = w / (sqrt(w^T Sigma w)) and kappa = 1 / (expected excess return)
    kappa = cp.Variable(nonneg=True)
    y = cp.Variable(n, nonneg=True)

    objective = cp.Minimize(cp.quad_form(y, sigma))
    constraints = [
        (mu - RISK_FREE_RATE) @ y == 1,
        cp.sum(y) == kappa,
        y >= 0,
    ]

    problem = cp.Problem(objective, constraints)
    problem.solve(solver=cp.CLARABEL)

    if problem.status not in ("optimal", "optimal_inaccurate"):
        raise RuntimeError(f"Optimizer failed with status: {problem.status}")

    # Recover weights by normalizing y
    raw_weights = y.value / kappa.value
    raw_weights = np.clip(raw_weights, 0, 1)
    raw_weights = raw_weights / raw_weights.sum()

    # Compute portfolio metrics with final weights
    port_ret = float(mu @ raw_weights)
    port_vol = float(np.sqrt(raw_weights @ sigma @ raw_weights))
    sharpe = (port_ret - RISK_FREE_RATE) / port_vol if port_vol > 0 else 0.0

    # Sortino: only penalize downside deviation
    daily_excess = returns.values @ raw_weights - (RISK_FREE_RATE / TRADING_DAYS)
    downside = daily_excess[daily_excess < 0]
    downside_std = np.std(downside) * np.sqrt(TRADING_DAYS) if len(downside) > 0 else port_vol
    sortino = (port_ret - RISK_FREE_RATE) / downside_std if downside_std > 0 else 0.0

    weights_dict = {ticker: round(float(w), 4) for ticker, w in zip(tickers, raw_weights)}

    return OptimizationResult(
        weights=weights_dict,
        expected_annual_return=round(port_ret, 4),
        annual_volatility=round(port_vol, 4),
        sharpe_ratio=round(sharpe, 4),
        sortino_ratio=round(sortino, 4),
    )


def build_efficient_frontier(returns: pd.DataFrame, num_points: int = 40) -> list[dict]:
    """
    Compute the efficient frontier by solving for minimum-variance portfolios
    at a range of target returns. Returns a list of (volatility, return) points
    for plotting.
    """
    tickers = list(returns.columns)
    n = len(tickers)

    mu = returns.mean().values * TRADING_DAYS
    sigma = returns.cov().values * TRADING_DAYS

    min_ret = float(mu.min())
    max_ret = float(mu.max())
    target_returns = np.linspace(min_ret, max_ret, num_points)

    frontier = []
    for target in target_returns:
        w = cp.Variable(n)
        objective = cp.Minimize(cp.quad_form(w, sigma))
        constraints = [
            mu @ w == target,
            cp.sum(w) == 1,
            w >= 0,
        ]
        prob = cp.Problem(objective, constraints)
        prob.solve(solver=cp.CLARABEL)

        if prob.status in ("optimal", "optimal_inaccurate") and w.value is not None:
            vol = float(np.sqrt(w.value @ sigma @ w.value))
            frontier.append({"volatility": round(vol, 4), "return": round(target, 4)})

    return frontier
