import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Database, ShieldAlert, Paintbrush } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

function SettingsPage() {
  const [numRecords, setNumRecords] = useState(parseInt(localStorage.getItem('numRecords')) || 800);
  const [riskAppetite, setRiskAppetite] = useState(localStorage.getItem('riskAppetite') || "Moderate");
  const [theme, setTheme] = useState(localStorage.getItem('appTheme') || 'cyan-gold');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  // Sync actual record size from backend on mount
  useEffect(() => {
    axios.get(`${API_BASE}/data-summary`)
      .then(res => {
         setNumRecords(res.data.total_records);
         localStorage.setItem('numRecords', res.data.total_records);
      })
      .catch(console.error);
  }, []);

  // Persist dropdown and slider choices to Local Storage
  useEffect(() => {
    localStorage.setItem('riskAppetite', riskAppetite);
  }, [riskAppetite]);

  useEffect(() => {
    localStorage.setItem('numRecords', numRecords);
  }, [numRecords]);

  // Functional UI/UX Setting: Live CSS Variable Injection & Persist Theme
  useEffect(() => {
    localStorage.setItem('appTheme', theme);
    const root = document.documentElement;
    if (theme === 'cyan-gold') {
      root.style.setProperty('--accent-cyan', '#00d4ff');
      root.style.setProperty('--accent-gold', '#f0b429');
    } else if (theme === 'neon-pink') {
      root.style.setProperty('--accent-cyan', '#b829ea');
      root.style.setProperty('--accent-gold', '#ff007f');
    } else if (theme === 'emerald') {
      root.style.setProperty('--accent-cyan', '#00c3ff');
      root.style.setProperty('--accent-gold', '#00ffaa');
    }
  }, [theme]);

  const handleRegenerate = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const res = await axios.post(`${API_BASE}/regenerate-data`, { 
        num_records: numRecords,
        risk_appetite: riskAppetite
      });
      setStatus({ type: 'success', msg: `Successfully regenerated dataset with ${res.data.total_records} records under a ${riskAppetite} risk appetite policy.` });
    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', msg: "Failed to regenerate data. Check backend connection." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadein">
      <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>⚙️ System Settings</h1>
      <p className="hero-subtitle">Manage data pipelines, core algorithms, and dashboard aesthetics.</p>
      <hr />

      {status && (
        <div className="glass-card animate-fadein" style={{ padding: '16px', marginBottom: '24px', borderLeft: `4px solid ${status.type === 'success' ? '#00e676' : '#ff5252'}` }}>
          <p style={{ margin: 0, color: status.type === 'success' ? '#00e676' : '#ff5252' }}>{status.msg}</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
        
        {/* Data Engine Config */}
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Database size={20} color="var(--accent-gold)" /> Data Engine</h3>
          <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Utilizes the Python backend to synthesize enterprise portfolios. 
              Adjust the record volume generated.
            </p>
            
            <label style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '12px' }}>
              Portfolio Size: <b style={{ color: 'var(--accent-cyan)' }}>{numRecords}</b> records
            </label>
            <input 
              type="range" 
              min="100" 
              max="5000" 
              step="100" 
              value={numRecords} 
              onChange={(e) => setNumRecords(parseInt(e.target.value))}
              style={{ width: '100%', marginBottom: '24px' }}
            />
          </div>
        </div>

        {/* Risk Policy Options */}
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><ShieldAlert size={20} color="var(--accent-gold)" /> Risk Policy</h3>
          <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Adjusts algorithmic risk boundary thresholds for Data Synthesis and Labeling logic.
            </p>

            <label style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '12px' }}>
              Risk Appetite Horizon
            </label>
            <select 
              value={riskAppetite} 
              onChange={e => setRiskAppetite(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'rgba(0,0,0,0.3)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }}
            >
              <option value="Conservative">Conservative (High Default Sensitivity)</option>
              <option value="Moderate">Moderate (Balanced Profile)</option>
              <option value="Aggressive">Aggressive (Growth Thresholds)</option>
            </select>
          </div>
        </div>

        {/* UI Theme Config */}
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Paintbrush size={20} color="var(--accent-gold)" /> UI Theme</h3>
          <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Modify the global CSS Accent Colors dynamically across the entire application interface.
            </p>

            <label style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '12px' }}>
              Global Color Palette
            </label>
            <select 
              value={theme} 
              onChange={e => setTheme(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'rgba(0,0,0,0.3)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }}
            >
              <option value="cyan-gold">Deep Space (Cyan & Gold)</option>
              <option value="neon-pink">Cyberpunk (Neon Pink & Purple)</option>
              <option value="emerald">Emerald Matrix (Bright Green & Blue)</option>
            </select>
          </div>
        </div>

      </div>

      <div className="glass-card" style={{ marginTop: '24px', padding: '24px', background: 'rgba(240, 180, 41, 0.05)', border: '1px solid rgba(240, 180, 41, 0.2)' }}>
         <div className="stButton">
            <button 
              onClick={handleRegenerate} 
              disabled={loading}
              style={{ width: '100%', padding: '14px', fontSize: '1.1rem' }}
            >
              {loading ? "🔄 Synthesizing Framework Data..." : "⚡ Execute Pipeline & Regenerate State"}
            </button>
         </div>
      </div>
    </div>
  );
}

export default SettingsPage;
