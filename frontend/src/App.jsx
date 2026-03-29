import React, { useState, useEffect } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import axios from 'axios';
import { Home, BarChart2, Cpu, GitBranch, Search, Target, Settings } from 'lucide-react';
import HomePage from './pages/Home';
import EdaPage from './pages/EDA';
import ModelTrainingPage from './pages/ModelTraining';
import TreeVizPage from './pages/TreeViz';
import ShapPage from './pages/SHAP';
import PredictorPage from './pages/Predictor';
import SettingsPage from './pages/Settings';

const API_BASE = 'http://localhost:8000/api';

function App() {
  const [dataSummary, setDataSummary] = useState(null);

  const [isTrained, setIsTrained] = useState(false);
  const [currentPolicy, setCurrentPolicy] = useState(localStorage.getItem('riskAppetite') || "Moderate");

  useEffect(() => {
    // Initial fetch
    axios.get(`${API_BASE}/data-summary`).then(res => setDataSummary(res.data)).catch(console.error);
    
    // Live polling for system status (Ultimate Flex for Web Apps)
    const checkStatus = () => {
      axios.get(`${API_BASE}/status`)
        .then(res => setIsTrained(res.data.is_trained))
        .catch(() => setIsTrained(false));
      setCurrentPolicy(localStorage.getItem('riskAppetite') || "Moderate");
    };
    checkStatus();
    const intervalId = setInterval(checkStatus, 2500);

    // Persist global theme
    const savedTheme = localStorage.getItem('appTheme') || 'cyan-gold';
    const root = document.documentElement;
    if (savedTheme === 'cyan-gold') {
      root.style.setProperty('--accent-cyan', '#00d4ff');
      root.style.setProperty('--accent-gold', '#f0b429');
    } else if (savedTheme === 'neon-pink') {
      root.style.setProperty('--accent-cyan', '#b829ea');
      root.style.setProperty('--accent-gold', '#ff007f');
    } else if (savedTheme === 'emerald') {
      root.style.setProperty('--accent-cyan', '#00c3ff');
      root.style.setProperty('--accent-gold', '#00ffaa');
    }

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="stApp">
      {/* Sidebar */}
      <div data-testid="stSidebar" style={{ width: '320px', position: 'fixed', height: '100vh', padding: '24px', overflowY: 'auto' }}>
        <div style={{ padding: '8px 0 12px 0' }}>
          <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '2.5px', color: '#5a6380', marginBottom: '4px' }}>Dashboard</p>
          <p style={{ fontSize: '1.3rem', fontWeight: 800, background: 'linear-gradient(90deg, var(--accent-gold), var(--accent-cyan))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', margin: 0 }}>Venture Debt AI</p>
        </div>

        <hr />

        {/* Navigation */}
        <div className="stMarkdown">
          <NavLink to="/" end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Home size={18} /> <span><b>Home</b> — Overview & Stats</span>
          </NavLink>
          <NavLink to="/eda" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <BarChart2 size={18} /> <span><b>EDA</b> — Data Exploration</span>
          </NavLink>
          <NavLink to="/train" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Cpu size={18} /> <span><b>Model Training</b> — Comparison</span>
          </NavLink>
          <NavLink to="/tree" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <GitBranch size={18} /> <span><b>Tree Viz</b> — Decision Tree</span>
          </NavLink>
          <NavLink to="/shap" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Search size={18} /> <span><b>SHAP</b> — Explainability</span>
          </NavLink>
          <NavLink to="/predict" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Target size={18} /> <span><b>Predictor</b> — Live Risk Check</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
             <Settings size={18} /> <span><b>Settings</b> — System Config</span>
          </NavLink>
        </div>

        {/* Live System State Component */}
        <div className="glass-card" style={{ padding: '16px 18px', background: 'rgba(0,0,0,0.4)', borderColor: 'rgba(255,255,255,0.03)' }}>
          <p style={{ color: '#5a6380', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 12px 0' }}>Engine Status</p>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AI Models</span>
            {isTrained ? (
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#00e676', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="pulse" style={{ width: 6, height: 6, background: '#00e676', borderRadius: '50%', display: 'inline-block' }}></span>
                TRAINED & ACTIVE
              </span>
            ) : (
               <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff5252', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: 6, height: 6, background: '#ff5252', borderRadius: '50%', display: 'inline-block' }}></span>
                WIPED (Require Training)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Risk Policy</span>
            <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>{currentPolicy}</span>
          </div>

          {dataSummary && (
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
               <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Synthetic Batch</span>
               <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-gold)' }}>{dataSummary.total_records.toLocaleString()} Records</span>
             </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ marginLeft: '320px', padding: '40px 60px', minHeight: '100vh', maxWidth: '1400px' }}>
        <Routes>
          <Route path="/" element={<HomePage dataSummary={dataSummary} />} />
          <Route path="/eda" element={<EdaPage />} />
          <Route path="/train" element={<ModelTrainingPage />} />
          <Route path="/tree" element={<TreeVizPage />} />
          <Route path="/shap" element={<ShapPage />} />
          <Route path="/predict" element={<PredictorPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
