import { useState } from "react";
import PlotWrapper from "./PlotWrapper";

const TOOLTIPS = {
  var_hist: "Historical VaR: the actual worst-case daily loss at this confidence level, based purely on past data. No assumptions about return distributions.",
  var_param: "Parametric VaR: calculated by assuming returns follow a normal bell curve. Faster to compute but underestimates risk when markets behave unusually.",
  es: "Expected Shortfall (CVaR): the average loss on the days that are worse than VaR. Regulators now prefer this over VaR because it captures how bad the worst days actually are.",
  drawdown: "Max Drawdown: the largest peak-to-trough drop in portfolio value over the entire history. The biggest hole you ever fell into.",
};

function fmt(value, portfolioSize) {
  const pct = (value * 100).toFixed(2);
  if (!portfolioSize) return { pct: `${pct}%`, dollar: null };
  const dollar = (value * portfolioSize).toFixed(2);
  return { pct: `${pct}%`, dollar: `$${Math.abs(dollar).toLocaleString()}` };
}

function RiskCard({ label, value, tooltip, portfolioSize }) {
  const { pct, dollar } = fmt(value, portfolioSize);

  return (
    <div className="metric-card" title={tooltip}>
      <span className="metric-value" style={{ color: "#ef4444" }}>
        {dollar ? `-${dollar}` : pct}
      </span>
      {dollar && (
        <span className="metric-secondary">{pct}</span>
      )}
      <span className="metric-label">{label}</span>
      <span className="metric-tooltip-hint">hover for explanation</span>
    </div>
  );
}

export default function RiskPanel({ risk }) {
  const [portfolioSize, setPortfolioSize] = useState("");

  if (!risk) return null;

  const {
    var_95_historical, var_99_historical,
    var_95_parametric, var_99_parametric,
    expected_shortfall_95, expected_shortfall_99,
    max_drawdown, risk_contribution, correlation_matrix,
  } = risk;

  const { tickers, matrix } = correlation_matrix;
  const size = portfolioSize ? parseFloat(portfolioSize.replace(/,/g, "")) : null;

  // Correlation heatmap
  const heatmapData = [{
    type: "heatmap",
    z: matrix,
    x: tickers,
    y: tickers,
    colorscale: [
      [0, "#1e3a5f"],
      [0.5, "#1a1a35"],
      [1, "#7c2d12"],
    ],
    zmin: -1,
    zmax: 1,
    text: matrix.map(row => row.map(v => v.toFixed(2))),
    texttemplate: "%{text}",
    showscale: true,
    colorbar: { tickfont: { color: "#94a3b8" }, outlinecolor: "transparent" },
  }];

  const heatmapLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: { color: "#e2e8f0" },
    xaxis: { color: "#94a3b8", side: "bottom" },
    yaxis: { color: "#94a3b8", autorange: "reversed" },
    margin: { t: 10, b: 60, l: 80, r: 20 },
  };

  // Risk contribution bar
  const rcTickers = Object.keys(risk_contribution);
  const rcValues = rcTickers.map(t => (risk_contribution[t] * 100).toFixed(2));

  const rcData = [{
    type: "bar",
    x: rcTickers,
    y: rcValues,
    marker: {
      color: ["#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ef4444",
              "#06b6d4", "#f97316", "#84cc16", "#ec4899", "#14b8a6"],
      line: { color: "#1a1a2e", width: 1 },
    },
    text: rcValues.map(v => `${v}%`),
    textposition: "outside",
    textfont: { color: "#e2e8f0" },
  }];

  const rcLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "rgba(255,255,255,0.03)",
    font: { color: "#e2e8f0" },
    xaxis: { color: "#94a3b8", gridcolor: "rgba(255,255,255,0.08)" },
    yaxis: {
      title: "% of Total Risk",
      color: "#94a3b8",
      gridcolor: "rgba(255,255,255,0.08)",
    },
    margin: { t: 20, b: 40, l: 60, r: 20 },
  };

  return (
    <section className="results-section">
      <h2 className="results-title">Risk Analytics</h2>

      {/* Portfolio size input */}
      <div className="portfolio-size-input">
        <label htmlFor="portfolio-size">How much are you investing?</label>
        <div className="portfolio-size-field">
          <span className="dollar-prefix">$</span>
          <input
            id="portfolio-size"
            type="number"
            placeholder="50000"
            value={portfolioSize}
            onChange={e => setPortfolioSize(e.target.value)}
            min="0"
          />
        </div>
        {size && (
          <p className="portfolio-size-hint">
            All risk numbers are now showing dollar amounts based on ${size.toLocaleString()} invested.
          </p>
        )}
      </div>

      <div className="risk-grid">
        <div className="risk-group">
          <h3 className="risk-group-title">Value at Risk — Historical</h3>
          <p className="chart-subtitle">Based on actual past returns. No distribution assumed.</p>
          <div className="metrics-row metrics-row-2">
            <RiskCard label="VaR 95% (Daily)" value={var_95_historical} tooltip={TOOLTIPS.var_hist} portfolioSize={size} />
            <RiskCard label="VaR 99% (Daily)" value={var_99_historical} tooltip={TOOLTIPS.var_hist} portfolioSize={size} />
          </div>
        </div>

        <div className="risk-group">
          <h3 className="risk-group-title">Value at Risk — Parametric</h3>
          <p className="chart-subtitle">Assumes returns follow a normal distribution.</p>
          <div className="metrics-row metrics-row-2">
            <RiskCard label="VaR 95% (Daily)" value={var_95_parametric} tooltip={TOOLTIPS.var_param} portfolioSize={size} />
            <RiskCard label="VaR 99% (Daily)" value={var_99_parametric} tooltip={TOOLTIPS.var_param} portfolioSize={size} />
          </div>
        </div>

        <div className="risk-group">
          <h3 className="risk-group-title">Expected Shortfall</h3>
          <p className="chart-subtitle">Average loss on days worse than VaR. Preferred by regulators.</p>
          <div className="metrics-row metrics-row-2">
            <RiskCard label="ES 95% (Daily)" value={expected_shortfall_95} tooltip={TOOLTIPS.es} portfolioSize={size} />
            <RiskCard label="ES 99% (Daily)" value={expected_shortfall_99} tooltip={TOOLTIPS.es} portfolioSize={size} />
          </div>
        </div>

        <div className="risk-group">
          <h3 className="risk-group-title">Max Drawdown</h3>
          <p className="chart-subtitle">Largest peak-to-trough drop in portfolio history.</p>
          <div className="metrics-row metrics-row-1">
            <RiskCard label="Max Drawdown" value={max_drawdown} tooltip={TOOLTIPS.drawdown} portfolioSize={size} />
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Risk Contribution by Asset</h3>
          <p className="chart-subtitle">Which stock is responsible for most of your portfolio risk.</p>
          <PlotWrapper data={rcData} layout={rcLayout} style={{ width: "100%", height: 300 }} />
        </div>

        <div className="chart-card">
          <h3>Correlation Heatmap</h3>
          <p className="chart-subtitle">How assets move relative to each other. Lower correlation means better diversification.</p>
          <PlotWrapper data={heatmapData} layout={heatmapLayout} style={{ width: "100%", height: 300 }} />
        </div>
      </div>
    </section>
  );
}
