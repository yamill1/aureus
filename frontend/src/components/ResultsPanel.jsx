import Plot from "react-plotly.js";

const TOOLTIP = {
  expected_annual_return: "The average yearly gain the optimizer expects based on 3 years of historical data. Not a guarantee.",
  annual_volatility: "How much the portfolio's value is expected to swing up or down in a year. Lower is calmer.",
  sharpe_ratio: "Return above the risk-free rate divided by volatility. Higher is better. Above 1.0 is considered strong.",
  sortino_ratio: "Like the Sharpe ratio but only penalizes downward swings, not upward ones. A more investor-friendly measure.",
};

function MetricCard({ label, value, tooltipKey }) {
  const isPercent = tooltipKey === "expected_annual_return" || tooltipKey === "annual_volatility";
  const display = isPercent ? `${(value * 100).toFixed(2)}%` : value.toFixed(3);

  return (
    <div className="metric-card" title={TOOLTIP[tooltipKey]}>
      <span className="metric-value">{display}</span>
      <span className="metric-label">{label}</span>
      <span className="metric-tooltip-hint">hover for explanation</span>
    </div>
  );
}

export default function ResultsPanel({ result }) {
  const { weights, metrics, efficient_frontier } = result;

  const tickers = Object.keys(weights);
  const weightValues = Object.values(weights);

  // Pie chart data for portfolio weights
  const pieData = [
    {
      type: "pie",
      labels: tickers,
      values: weightValues,
      hole: 0.4,
      textinfo: "label+percent",
      textfont: { color: "#e2e8f0", size: 13 },
      marker: {
        colors: ["#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ef4444",
                 "#06b6d4", "#f97316", "#84cc16", "#ec4899", "#14b8a6"],
        line: { color: "#1a1a2e", width: 2 },
      },
    },
  ];

  const pieLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: { color: "#e2e8f0" },
    showlegend: false,
    margin: { t: 10, b: 10, l: 10, r: 10 },
    annotations: [
      {
        text: "Weights",
        x: 0.5,
        y: 0.5,
        font: { size: 14, color: "#94a3b8" },
        showarrow: false,
      },
    ],
  };

  // Efficient frontier scatter chart
  const frontierX = efficient_frontier.map((p) => (p.volatility * 100).toFixed(2));
  const frontierY = efficient_frontier.map((p) => (p.return * 100).toFixed(2));

  const frontierData = [
    {
      type: "scatter",
      mode: "lines",
      x: frontierX,
      y: frontierY,
      name: "Efficient Frontier",
      line: { color: "#f59e0b", width: 2.5 },
    },
    {
      type: "scatter",
      mode: "markers",
      x: [(metrics.annual_volatility * 100).toFixed(2)],
      y: [(metrics.expected_annual_return * 100).toFixed(2)],
      name: "Your Portfolio",
      marker: { color: "#10b981", size: 12, symbol: "star" },
    },
  ];

  const frontierLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "rgba(255,255,255,0.03)",
    font: { color: "#e2e8f0" },
    xaxis: {
      title: "Annual Volatility (%)",
      gridcolor: "rgba(255,255,255,0.08)",
      color: "#94a3b8",
    },
    yaxis: {
      title: "Expected Annual Return (%)",
      gridcolor: "rgba(255,255,255,0.08)",
      color: "#94a3b8",
    },
    legend: { font: { color: "#e2e8f0" } },
    margin: { t: 20, b: 50, l: 60, r: 20 },
  };

  // Weight breakdown bar chart
  const barData = [
    {
      type: "bar",
      x: tickers,
      y: weightValues.map((w) => (w * 100).toFixed(2)),
      marker: {
        color: ["#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ef4444",
                "#06b6d4", "#f97316", "#84cc16", "#ec4899", "#14b8a6"],
        line: { color: "#1a1a2e", width: 1 },
      },
      text: weightValues.map((w) => `${(w * 100).toFixed(1)}%`),
      textposition: "outside",
      textfont: { color: "#e2e8f0" },
    },
  ];

  const barLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "rgba(255,255,255,0.03)",
    font: { color: "#e2e8f0" },
    xaxis: { color: "#94a3b8", gridcolor: "rgba(255,255,255,0.08)" },
    yaxis: {
      title: "Weight (%)",
      color: "#94a3b8",
      gridcolor: "rgba(255,255,255,0.08)",
      range: [0, Math.max(...weightValues) * 110],
    },
    margin: { t: 20, b: 40, l: 60, r: 20 },
  };

  const plotConfig = { displayModeBar: false, responsive: true };

  return (
    <section className="results-section">
      <h2 className="results-title">Optimized Portfolio</h2>

      <div className="metrics-row">
        <MetricCard label="Expected Annual Return" value={metrics.expected_annual_return} tooltipKey="expected_annual_return" />
        <MetricCard label="Annual Volatility" value={metrics.annual_volatility} tooltipKey="annual_volatility" />
        <MetricCard label="Sharpe Ratio" value={metrics.sharpe_ratio} tooltipKey="sharpe_ratio" />
        <MetricCard label="Sortino Ratio" value={metrics.sortino_ratio} tooltipKey="sortino_ratio" />
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Portfolio Weights</h3>
          <Plot data={pieData} layout={pieLayout} config={plotConfig} style={{ width: "100%", height: 300 }} />
        </div>

        <div className="chart-card">
          <h3>Weight Breakdown</h3>
          <Plot data={barData} layout={barLayout} config={plotConfig} style={{ width: "100%", height: 300 }} />
        </div>

        <div className="chart-card chart-wide">
          <h3>Efficient Frontier</h3>
          <p className="chart-subtitle">Every point on the curve is an optimal portfolio. The star is yours.</p>
          <Plot data={frontierData} layout={frontierLayout} config={plotConfig} style={{ width: "100%", height: 350 }} />
        </div>
      </div>

      <div className="weights-table">
        <h3>Allocation Detail</h3>
        <table>
          <thead>
            <tr>
              <th>Ticker</th>
              <th>Weight</th>
              <th>Allocation (per $10,000)</th>
            </tr>
          </thead>
          <tbody>
            {tickers.map((ticker) => (
              <tr key={ticker}>
                <td className="ticker-cell">{ticker}</td>
                <td>{(weights[ticker] * 100).toFixed(2)}%</td>
                <td>${(weights[ticker] * 10000).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
