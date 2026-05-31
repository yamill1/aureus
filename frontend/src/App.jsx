import { useState } from "react";
import TickerInput from "./components/TickerInput";
import ResultsPanel from "./components/ResultsPanel";
import RiskPanel from "./components/RiskPanel";
import StockLookup from "./components/StockLookup";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleOptimize(tickers, riskLevel) {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${API_BASE}/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickers, risk_level: riskLevel }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Something went wrong. Please try again.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1 className="logo">AUREUS</h1>
          <p className="tagline">Portfolio optimization. Risk clarity. Built on discipline.</p>
        </div>
      </header>

      <main className="app-main">
        <StockLookup />
        <TickerInput onOptimize={handleOptimize} loading={loading} />

        {error && (
          <div className="error-banner">
            <span>Error: {error}</span>
          </div>
        )}

        {loading && (
          <div className="loading-state">
            <div className="spinner" />
            <p>Fetching market data and optimizing your portfolio...</p>
          </div>
        )}

        {result && !loading && <ResultsPanel result={result} />}
        {result && !loading && result.risk && <RiskPanel risk={result.risk} />}
      </main>

      <footer className="app-footer">
        <p>Aureus uses mean-variance optimization (Markowitz, 1952). Past performance does not guarantee future results.</p>
      </footer>
    </div>
  );
}
