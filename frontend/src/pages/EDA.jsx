import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import DefaultPlot from 'react-plotly.js';
const Plot = DefaultPlot.default || DefaultPlot;

const API_BASE = 'http://localhost:8000/api';

const BG_DEEP = "#06091f";
const GRID_COLOR = "rgba(255,255,255,0.04)";
const FONT_COLOR = "#e8ecf4";

const RISK_COLORS = {
  Low: "#00e676",
  Medium: "#ffab00",
  High: "#ff5252",
};

function EdaPage() {
  const [data, setData] = useState(null);
  const [featuresInfo, setFeaturesInfo] = useState({ columns: [], descriptions: {} });
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedFeature, setSelectedFeature] = useState('monthly_burn_rate');
  const [correlationTarget, setCorrelationTarget] = useState('risk_tier');

  useEffect(() => {
    Promise.all([
      axios.get(`${API_BASE}/dataset`),
      axios.get(`${API_BASE}/features`)
    ]).then(([dataRes, featRes]) => {
      setData(dataRes.data);
      setFeaturesInfo(featRes.data);
      setLoading(false);
    }).catch(console.error);
  }, []);

  const styleLayout = (title) => ({
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(8, 12, 32, 0.6)",
    font: { color: FONT_COLOR, family: "Inter" },
    title: { font: { color: "#ffd76e", size: 16 } },
    margin: { t: 50, b: 40, l: 50, r: 30 },
    xaxis: { gridcolor: GRID_COLOR, zerolinecolor: GRID_COLOR },
    yaxis: { gridcolor: GRID_COLOR, zerolinecolor: GRID_COLOR },
    legend: { bgcolor: "rgba(8,12,32,0.9)", bordercolor: "rgba(255,255,255,0.06)", borderwidth: 1, font: { color: "#8892b0" } },
  });

  if (loading || !data) {
    return <div style={{ textAlign: 'center', marginTop: '100px', color: '#8890a8' }}>Loading Data Exploration...</div>;
  }

  // --- Distributions ---
  const histData = Object.keys(RISK_COLORS).map(tier => {
    const tierData = data.filter(d => d.risk_tier === tier).map(d => d[selectedFeature]);
    return {
      x: tierData,
      name: `${tier} Risk`,
      type: 'histogram',
      marker: { color: RISK_COLORS[tier], line: { color: BG_DEEP, width: 1.5 } },
      opacity: 0.8,
    };
  });

  const boxData = Object.keys(RISK_COLORS).map(tier => {
    const tierData = data.filter(d => d.risk_tier === tier).map(d => d[selectedFeature]);
    return {
      y: tierData,
      x: Array(tierData.length).fill(tier),
      name: `${tier} Risk`,
      type: 'box',
      marker: { color: RISK_COLORS[tier] },
      boxpoints: 'Outliers',
    };
  });

  // --- Risk Drivers (Scatter based on Investor Tier) ---
  const investorTiers = [...new Set(data.map(d => d.investor_tier))].sort();
  const barData = investorTiers.map(tier => {
    const tierGroup = data.filter(d => d.investor_tier === tier);
    const yVals = Object.keys(RISK_COLORS).map(r => tierGroup.filter(d => d.risk_tier === r).length);
    return {
      x: Object.keys(RISK_COLORS),
      y: yVals,
      name: tier,
      type: 'bar',
      marker: {
        color: tier === "Tier 1" ? "#00d4ff" : tier === "Tier 2" ? "#3b4cca" : "#e0e0e0",
        line: { color: BG_DEEP, width: 1 }
      }
    };
  });

  return (
    <div className="animate-fadein">
      <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📊 Exploratory Data Analysis</h1>
      <p className="hero-subtitle">Analyze feature distributions, correlations, and key risk drivers.</p>
      <hr />

      {/* Dataset Preview */}
      <h3>🔍 Dataset Preview</h3>
      <div className="glass-card" style={{ overflowX: 'auto', padding: '16px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
              {Object.keys(data[0]).slice(0, 10).map(k => (
                <th key={k} style={{ padding: '8px', color: 'var(--accent-gold)' }}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 5).map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                {Object.keys(row).slice(0, 10).map(k => (
                  <td key={k} style={{ padding: '8px', color: 'var(--text-primary)' }}>
                    {typeof row[k] === 'number' && Number.isFinite(row[k]) && !Number.isInteger(row[k]) ? row[k].toFixed(2) : String(row[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <hr />

      {/* Distribution Analysis */}
      <h3>📈 Feature Distributions</h3>
      <div style={{ marginBottom: '16px' }}>
        <select 
          value={selectedFeature} 
          onChange={e => setSelectedFeature(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }}
        >
          {featuresInfo.columns.map(f => (
            <option key={f} value={f}>{featuresInfo.descriptions[f] || f}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <Plot
            data={histData}
            layout={{...styleLayout(`Histogram: ${featuresInfo.descriptions[selectedFeature] || selectedFeature}`), barmode: 'overlay', height: 400}}
            style={{ width: '100%' }}
            useResizeHandler={true}
          />
        </div>
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <Plot
            data={boxData}
            layout={{...styleLayout(`Box Plot: ${featuresInfo.descriptions[selectedFeature] || selectedFeature}`), height: 400}}
            style={{ width: '100%' }}
            useResizeHandler={true}
          />
        </div>
      </div>

      <hr />
      
      {/* Risk Drivers */}
      <h3>🧩 Risk Drivers</h3>
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <Plot
          data={barData}
          layout={{...styleLayout("Risk Tier vs. Investor Tier"), barmode: 'group', height: 450}}
          style={{ width: '100%' }}
          useResizeHandler={true}
        />
      </div>

    </div>
  );
}

export default EdaPage;
