import React, { useState } from 'react';
import axios from 'axios';
import DefaultPlot from 'react-plotly.js';
const Plot = DefaultPlot.default || DefaultPlot;
import { Play } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';
const FONT_COLOR = "#e8ecf4";
const GRID_COLOR = "rgba(255,255,255,0.04)";
const BG_DEEP = "#06091f";

function ModelTrainingPage() {
  const [maxDepth, setMaxDepth] = useState(6);
  const [minSamplesLeaf, setMinSamplesLeaf] = useState(10);
  
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  
  const [selectedRocClass, setSelectedRocClass] = useState('Low');
  const [selectedCmModel, setSelectedCmModel] = useState('XGBoost');

  const handleTrain = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/train`, {
        max_depth: maxDepth,
        min_samples_leaf: minSamplesLeaf
      });
      setResults(res.data);
      if (res.data.classes?.length > 0) setSelectedRocClass(res.data.classes[0]);
    } catch (err) {
      console.error(err);
      alert("Failed to train models. Check console.");
    } finally {
      setLoading(false);
    }
  };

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

  return (
    <div className="animate-fadein">
      <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🤖 Model Training & Comparison</h1>
      <p className="hero-subtitle">Train Decision Tree, Random Forest, and XGBoost classifiers.</p>
      <hr />

      <h3>⚙️ Hyperparameters</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginBottom: '24px' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <label style={{ display: 'block', marginBottom: '10px', color: 'var(--text-secondary)' }}>Max Depth: <b>{maxDepth}</b></label>
          <input 
            type="range" min="2" max="20" step="1" 
            value={maxDepth} onChange={e => setMaxDepth(parseInt(e.target.value))} 
            style={{ width: '100%', cursor: 'pointer' }}
          />
        </div>
        <div className="glass-card" style={{ padding: '20px' }}>
          <label style={{ display: 'block', marginBottom: '10px', color: 'var(--text-secondary)' }}>Min Samples Leaf: <b>{minSamplesLeaf}</b></label>
          <input 
            type="range" min="2" max="50" step="1" 
            value={minSamplesLeaf} onChange={e => setMinSamplesLeaf(parseInt(e.target.value))} 
            style={{ width: '100%', cursor: 'pointer' }}
          />
        </div>
      </div>

      <div className="stButton" style={{ marginBottom: '32px' }}>
        <button onClick={handleTrain} disabled={loading} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          {loading ? "🔄 Preparing data and training models..." : <><Play size={18} /> 🚀 Train All Models</>}
        </button>
      </div>

      {results ? (
        <div className="animate-fadein delay-1">
          <hr />
          <h3>📊 Performance Comparison</h3>
          
          <div className="glass-card-accent" style={{ marginBottom: '24px', padding: '16px 24px' }}>
            <p style={{ color: '#8892b0', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '1.5px', margin: 0 }}>Best Model</p>
            <p style={{ color: '#f0b429', fontSize: '1.3rem', fontWeight: 800, margin: '6px 0 0 0' }}>🏆 {results.best_model}</p>
          </div>

          <div className="glass-card" style={{ padding: 0, overflow: 'hidden', marginBottom: '32px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
                  <th style={{ padding: '12px 16px', color: 'var(--accent-gold)' }}>Model</th>
                  {Object.keys(results.models[results.best_model].metrics).map(m => (
                    <th key={m} style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(results.models).map(([name, data]) => (
                  <tr key={name} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: name === results.best_model ? 'rgba(240, 180, 41, 0.08)' : 'transparent' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: name === results.best_model ? 'var(--accent-gold)' : 'var(--text-primary)' }}>{name}</td>
                    {Object.values(data.metrics).map((val, i) => (
                      <td key={i} style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)' }}>{typeof val === 'number' ? val.toFixed(4) : val}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <hr />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
            {/* ROC Curve */}
            <div>
              <h3>📈 ROC Curves</h3>
              <select value={selectedRocClass} onChange={e => setSelectedRocClass(e.target.value)} style={{ padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none', marginBottom: '16px', width: '100%' }}>
                {results.classes.map(c => <option key={c} value={c}>{c} Risk Class</option>)}
              </select>

              <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <Plot
                  data={[
                    ...Object.entries(results.models).map(([mName, mData]) => {
                      const styles = {
                        "Decision Tree (CART)": { color: "#f0b429", dash: "solid" },
                        "Random Forest": { color: "#00e676", dash: "dash" },
                        "XGBoost": { color: "#00d4ff", dash: "dot" },
                      };
                      return {
                        x: mData.roc_data[selectedRocClass].fpr,
                        y: mData.roc_data[selectedRocClass].tpr,
                        type: 'scatter', mode: 'lines',
                        name: `${mName} (AUC=${mData.roc_data[selectedRocClass].auc.toFixed(3)})`,
                        line: { color: styles[mName]?.color || 'white', width: 2.5, dash: styles[mName]?.dash || 'solid' }
                      };
                    }),
                    { x: [0, 1], y: [0, 1], mode: 'lines', name: 'Random', line: { color: 'rgba(255,255,255,0.2)', dash: 'dash' } }
                  ]}
                  layout={{ ...styleLayout(`ROC Curve — ${selectedRocClass}`), height: 480 }}
                  style={{ width: '100%' }}
                  useResizeHandler={true}
                />
              </div>
            </div>

            {/* Confusion Matrix */}
            <div>
              <h3>🔢 Confusion Matrix</h3>
              <select value={selectedCmModel} onChange={e => setSelectedCmModel(e.target.value)} style={{ padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none', marginBottom: '16px', width: '100%' }}>
                {Object.keys(results.models).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              
              <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <Plot
                  data={[{
                    z: results.models[selectedCmModel].confusion_matrix,
                    x: results.classes,
                    y: results.classes,
                    type: 'heatmap',
                    colorscale: [[0, BG_DEEP], [0.5, "#f0b429"], [1, "#ff5252"]],
                    text: results.models[selectedCmModel].confusion_matrix,
                    texttemplate: "%{text}",
                    textfont: { size: 18, color: "white", family: "JetBrains Mono" },
                    hovertemplate: "Actual: %{y}<br>Predicted: %{x}<br>Count: %{z}<extra></extra>",
                  }]}
                  layout={{ ...styleLayout(`Confusion Matrix — ${selectedCmModel}`), height: 480 }}
                  style={{ width: '100%' }}
                  useResizeHandler={true}
                />
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ fontSize: '1.2rem', color: '#8892b0', margin: 0 }}>👆 Click <strong style={{ color: '#f0b429' }}>Train All Models</strong> to begin training and see results.</p>
        </div>
      )}
    </div>
  );
}

export default ModelTrainingPage;
