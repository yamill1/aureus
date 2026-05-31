import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta


def fetch_prices(tickers: list[str], years: int = 3) -> pd.DataFrame:
    """
    Download adjusted closing prices for the given tickers.
    Returns a DataFrame with dates as rows and tickers as columns.
    Raises ValueError if any ticker is invalid or has insufficient history.
    """
    end = datetime.today()
    start = end - timedelta(days=365 * years)

    raw = yf.download(
        tickers=tickers,
        start=start.strftime("%Y-%m-%d"),
        end=end.strftime("%Y-%m-%d"),
        auto_adjust=True,
        progress=False,
    )

    if raw.empty:
        raise ValueError("No price data returned. Check your ticker symbols.")

    # If multiple tickers, yfinance returns a multi-level column — grab Close only
    if len(tickers) == 1:
        prices = raw[["Close"]].copy()
        prices.columns = tickers
    else:
        prices = raw["Close"].copy()

    # Drop any tickers that came back completely empty (invalid symbols)
    missing = [t for t in tickers if t not in prices.columns or prices[t].isna().all()]
    if missing:
        raise ValueError(f"Could not find price data for: {', '.join(missing)}")

    # Drop rows where any ticker has a missing price
    prices = prices.dropna()

    min_required_days = 252  # roughly one trading year
    if len(prices) < min_required_days:
        raise ValueError(
            f"Not enough price history. Need at least 1 year of data, got {len(prices)} trading days."
        )

    return prices


def compute_returns(prices: pd.DataFrame) -> pd.DataFrame:
    """
    Convert prices to daily log returns.
    Log returns are preferred in finance because they are additive over time.
    """
    return prices.pct_change().dropna()
