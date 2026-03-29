import React, { useState, useEffect } from 'react';
import axios from 'axios';
import DefaultPlot from 'react-plotly.js';
const Plot = DefaultPlot.default || DefaultPlot;

const API_BASE = 'http://localhost:8000/api';

function TreeVizPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    axios.get(`${API_BASE}/tree-viz`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.detail || "Failed to load tree data."));
  }, []);

  if (error) {
    return (
      <div className="glass-card animate-fadein" style={{ textAlign: 'center', padding: '40px' }}>
        <p style={{ fontSize: '1.2rem', color: '#ff5252', margin: 0 }}>⚠️ {error}</p>
        <p style={{ color: '#8892b0', marginTop: '10px' }}>Make sure you have trained the models first.</p>
      </div>
    );
  }

  if (!data) {
    return <div style={{ textAlign: 'center', marginTop: '100px', color: '#8890a8' }}>Loading Tree Visualization...</div>;
  }

  const { feature_importances, tree_text_rules } = data;
  
  // Bar Chart Data
  const featNames = feature_importances.map(f => f.feature);
  const featVals = feature_importances.map(f => f.importance);

  return (
    <div className="animate-fadein">
      <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🌳 Decision Tree Visualization</h1>
      <p className="hero-subtitle">Understand how the CART model makes decisions through explicit rules.</p>
      <hr />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        {/* Feature Importances */}
        <div>
          <h3>🌟 Feature Importances (Gini)</h3>
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <Plot
              data={[{
                x: featVals,
                y: featNames,
                type: 'bar',
                orientation: 'h',
                marker: { color: "#f0b429", line: { color: "#06091f", width: 1.5 } }
              }]}
              layout={{
                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(8, 12, 32, 0.6)",
                font: { color: "#e8ecf4", family: "Inter" },
                margin: { t: 30, b: 50, l: 200, r: 30 },
                xaxis: { title: "Importance Score", gridcolor: "rgba(255,255,255,0.04)", zerolinecolor: "rgba(255,255,255,0.04)" },
                yaxis: { autorange: "reversed", gridcolor: "rgba(255,255,255,0.04)" },
                height: 500
              }}
              style={{ width: '100%' }}
              useResizeHandler={true}
            />
          </div>
        </div>

        {/* Tree Rules text block */}
        <div>
          <h3>📜 Decision Rules</h3>
          <div className="glass-card" style={{ padding: '24px', height: '500px', overflowY: 'auto' }}>
             <pre style={{ 
               fontFamily: 'var(--font-mono)', 
               fontSize: '0.85rem', 
               color: 'var(--accent-cyan)', 
               margin: 0,
               whiteSpace: 'pre-wrap'
             }}>
               {tree_text_rules}
             </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TreeVizPage;
