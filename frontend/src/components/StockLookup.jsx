import { useState } from "react";
import PlotWrapper from "./PlotWrapper";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const PERIODS = [
  { label: "1M", value: "1mo" },
  { label: "6M", value: "6mo" },
  { label: "1Y", value: "1y" },
  { label: "3Y", value: "3y" },
  { label: "5Y", value: "5y" },
];

export default function StockLookup() {
  const [ticker, setTicker] = useState("");
  const [period, setPeriod] = useState("1y");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSearch(e) {
    e.preventDefault();
    if (!ticker.trim()) return;
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch(`${API_BASE}/stock-history/${ticker.trim().toUpperCase()}?period=${period}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Could not fetch stock data.");
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePeriodChange(newPeriod) {
    setPeriod(newPeriod);
    if (!data) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/stock-history/${data.ticker}?period=${newPeriod}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Could not fetch stock data.");
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const chartData = data ? [{
    type: "scatter",
    mode: "lines",
    x: data.prices.map(p => p.date),
    y: data.prices.map(p => p.price),
    line: { color: "#f59e0b", width: 2 },
    fill: "tozeroy",
    fillcolor: "rgba(245, 158, 11, 0.06)",
    hovertemplate: "%{x}<br>$%{y:.2f}<extra></extra>",
  }] : [];

  const chartLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: { color: "#e2e8f0" },
    xaxis: {
      color: "#94a3b8",
      gridcolor: "rgba(255,255,255,0.05)",
      showgrid: false,
    },
    yaxis: {
      color: "#94a3b8",
      gridcolor: "rgba(255,255,255,0.08)",
      tickprefix: "$",
    },
    margin: { t: 10, b: 40, l: 70, r: 20 },
    showlegend: false,
  };

  const isPositive = data && data.stats.total_return >= 0;

  return (
    <section className="input-section">
      <div className="input-card">
        <h2>Stock Price History</h2>
        <p className="input-subtitle">
          Look up any stock and see its price history. Type a ticker symbol to get started.
        </p>

        <form onSubmit={handleSearch} className="stock-search-form">
          <input
            type="text"
            className="ticker-input stock-ticker-input"
            placeholder="AAPL, GOOGL, TSLA..."
            value={ticker}
            onChange={e => setTicker(e.target.value.toUpperCase())}
            disabled={loading}
            maxLength={6}
          />
          <button type="submit" className="optimize-btn" disabled={loading || !ticker.trim()}>
            {loading ? "Loading..." : "Search"}
          </button>
        </form>

        {error && <div className="error-banner" style={{ marginTop: 16 }}>{error}</div>}

        {data && (
          <div className="stock-results">
            <div className="stock-header">
              <span className="stock-ticker-label">{data.ticker}</span>
              {data.stats.current_price && (
                <span className="stock-price">${data.stats.current_price.toLocaleString()}</span>
              )}
              <span className="stock-return" style={{ color: isPositive ? "#10b981" : "#ef4444" }}>
                {isPositive ? "+" : ""}{data.stats.total_return}% ({PERIODS.find(p => p.value === period)?.label})
              </span>
            </div>

            <div className="stock-stats">
              {data.stats.year_high && (
                <div className="stock-stat">
                  <span className="stock-stat-value">${data.stats.year_high.toLocaleString()}</span>
                  <span className="stock-stat-label">52W High</span>
                </div>
              )}
              {data.stats.year_low && (
                <div className="stock-stat">
                  <span className="stock-stat-value">${data.stats.year_low.toLocaleString()}</span>
                  <span className="stock-stat-label">52W Low</span>
                </div>
              )}
              <div className="stock-stat">
                <span className="stock-stat-value" style={{ color: isPositive ? "#10b981" : "#ef4444" }}>
                  {isPositive ? "+" : ""}{data.stats.total_return}%
                </span>
                <span className="stock-stat-label">Total Return</span>
              </div>
            </div>

            <div className="period-selector">
              {PERIODS.map(p => (
                <button
                  key={p.value}
                  className={`period-btn ${period === p.value ? "active" : ""}`}
                  onClick={() => handlePeriodChange(p.value)}
                  disabled={loading}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <PlotWrapper
              data={chartData}
              layout={chartLayout}
              style={{ width: "100%", height: 320 }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
