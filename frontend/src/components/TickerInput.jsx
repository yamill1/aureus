import { useState } from "react";

const EXAMPLE_PORTFOLIOS = [
  { label: "Tech Giants", tickers: ["AAPL", "MSFT", "GOOGL", "NVDA", "META"] },
  { label: "Diversified", tickers: ["AAPL", "JPM", "JNJ", "XOM", "BRK-B"] },
  { label: "Growth", tickers: ["TSLA", "NVDA", "AMD", "SHOP", "COIN"] },
];

const RISK_OPTIONS = [
  { value: "low", label: "Conservative", description: "Lower risk. Optimizer minimizes volatility." },
  { value: "medium", label: "Balanced", description: "Maximum Sharpe ratio. Best risk-adjusted return." },
  { value: "high", label: "Aggressive", description: "Higher risk tolerated. Targets maximum return." },
];

export default function TickerInput({ onOptimize, loading }) {
  const [tickerInput, setTickerInput] = useState("");
  const [riskLevel, setRiskLevel] = useState("medium");

  function handleSubmit(e) {
    e.preventDefault();
    const tickers = tickerInput
      .toUpperCase()
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    onOptimize(tickers, riskLevel);
  }

  function loadExample(portfolio) {
    setTickerInput(portfolio.tickers.join(", "));
  }

  return (
    <section className="input-section">
      <div className="input-card">
        <h2>Build Your Portfolio</h2>
        <p className="input-subtitle">
          Enter 2 to 15 stock tickers separated by commas or spaces.
        </p>

        <div className="example-row">
          <span className="example-label">Examples:</span>
          {EXAMPLE_PORTFOLIOS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="example-btn"
              onClick={() => loadExample(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="optimize-form">
          <div className="field-group">
            <label htmlFor="tickers">Stock Tickers</label>
            <input
              id="tickers"
              type="text"
              value={tickerInput}
              onChange={(e) => setTickerInput(e.target.value)}
              placeholder="AAPL, MSFT, GOOGL, TSLA..."
              required
              disabled={loading}
              className="ticker-input"
            />
          </div>

          <div className="field-group">
            <label>Risk Preference</label>
            <div className="risk-options">
              {RISK_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`risk-option ${riskLevel === opt.value ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="risk"
                    value={opt.value}
                    checked={riskLevel === opt.value}
                    onChange={() => setRiskLevel(opt.value)}
                    disabled={loading}
                  />
                  <div>
                    <span className="risk-label">{opt.label}</span>
                    <span className="risk-desc">{opt.description}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <button type="submit" className="optimize-btn" disabled={loading || !tickerInput.trim()}>
            {loading ? "Optimizing..." : "Optimize Portfolio"}
          </button>
        </form>
      </div>
    </section>
  );
}
