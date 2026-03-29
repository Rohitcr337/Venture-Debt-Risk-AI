import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

function ShapPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [image, setImage] = useState(null);
  
  const [models] = useState(["XGBoost", "Random Forest", "Decision Tree (CART)"]);
  const [classes] = useState(["Low", "Medium", "High"]);
  
  const [selectedModel, setSelectedModel] = useState('XGBoost');
  const [selectedClass, setSelectedClass] = useState('High');

  useEffect(() => {
    // Check if models are trained
    axios.get(`${API_BASE}/status`).then(res => {
      if (!res.data.is_trained) setError("Models not trained yet.");
    }).catch(() => setError("Backend disconnected."));
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${API_BASE}/shap/beeswarm`, {
        model_name: selectedModel,
        class_name: selectedClass
      });
      setImage(res.data.image_base64);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to generate SHAP plot.");
      setImage(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadein">
      <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🔍 SHAP Explainability</h1>
      <p className="hero-subtitle">Understand feature impacts on model predictions globally across the dataset.</p>
      <hr />

      {error === "Models not trained yet." ? (
        <div className="glass-card animate-fadein" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ fontSize: '1.2rem', color: '#8892b0', margin: 0 }}>👆 Please train models first on the <strong style={{ color: '#f0b429' }}>Model Training</strong> page.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '32px' }}>
          
          {/* Controls Sidebar */}
          <div>
            <h3>🛠️ Controls</h3>
            <div className="glass-card" style={{ padding: '24px' }}>
              <label style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Select Model</label>
              <select 
                value={selectedModel} 
                onChange={e => setSelectedModel(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none', marginBottom: '24px' }}
              >
                {models.map(m => <option key={m} value={m}>{m}</option>)}
              </select>

              <label style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Target Risk Tier</label>
              <select 
                value={selectedClass} 
                onChange={e => setSelectedClass(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none', marginBottom: '24px' }}
              >
                {classes.map(c => <option key={c} value={c}>{c} Risk</option>)}
              </select>

              <div className="stButton">
                <button onClick={handleGenerate} disabled={loading} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                 {loading ? "Generating..." : <><Search size={18} /> Generate SHAP Plot</>}
                </button>
              </div>

              {error && <p style={{ color: '#ff5252', marginTop: '16px', fontSize: '0.9rem' }}>{error}</p>}
            </div>
          </div>

          {/* Plot Display */}
          <div>
            <h3>🐝 Beeswarm Plot</h3>
            <div className="glass-card" style={{ padding: '20px', minHeight: '500px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               {loading ? (
                 <p style={{ color: 'var(--text-secondary)' }}>Calculating Shapley values... This takes a few seconds.</p>
               ) : image ? (
                 <img src={image} alt="SHAP Beeswarm Plot" style={{ maxWidth: '100%', height: 'auto', borderRadius: '8px' }} />
               ) : (
                 <p style={{ color: 'var(--text-secondary)' }}>Configure parameters and click "Generate" to view feature impacts.</p>
               )}
            </div>

            <div className="glass-card-accent" style={{ marginTop: '24px', padding: '20px 24px' }}>
              <h4 style={{ color: 'var(--accent-gold)', marginTop: 0 }}>How to read this chart:</h4>
              <ul style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0, paddingLeft: '20px' }}>
                 <li style={{ marginBottom: '8px' }}><b>Y-axis:</b> Features ordered by overall importance.</li>
                 <li style={{ marginBottom: '8px' }}><b>X-axis:</b> SHAP value (impact on model prediction). Points to the right push the prediction higher for the selected risk tier.</li>
                 <li><b>Color:</b> Feature value (Red = High, Blue = Low).</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShapPage;
