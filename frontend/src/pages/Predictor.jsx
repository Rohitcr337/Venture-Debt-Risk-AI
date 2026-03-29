import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Download } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

function PredictorPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  
  // Form State
  const [inputs, setInputs] = useState({
    monthly_burn_rate: 151525,
    cash_runway_months: 18,
    arr: 2500000,
    mom_growth_rate: 0.15,
    last_funding_round: 5000000,
    debt_to_equity_ratio: 0.5,
    founder_experience_score: 7,
    loan_to_value_ratio: 0.25,
    warrant_coverage_pct: 0.10,
    market_sector: "SaaS",
    investor_tier: "Tier 1"
  });

  const [featuresInfo, setFeaturesInfo] = useState({ columns: [], descriptions: {} });

  useEffect(() => {
    // Check if trained
    axios.get(`${API_BASE}/status`).then(res => {
      if (!res.data.is_trained) setError("Models not trained yet.");
    }).catch(() => setError("Backend disconnected."));
    
    // Get feature metadata
    axios.get(`${API_BASE}/features`).then(res => setFeaturesInfo(res.data)).catch(console.error);
  }, []);

  const handleChange = (e) => {
    let { name, value, type } = e.target;
    if (type === "number" || type === "range") value = Number(value);
    setInputs(prev => ({ ...prev, [name]: value }));
  };

  const handlePredict = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${API_BASE}/predict`, inputs);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  const [pdfUrl, setPdfUrl] = useState(null);

  const fetchPdfBlob = async () => {
    if (!result) return null;
    const res = await axios.post(`${API_BASE}/report`, {
      startup_details: inputs,
      predicted_tier: result.predicted_tier,
      confidence_scores: result.confidence_scores,
      rationale: result.rationale,
      feature_contributions: result.feature_contributions
    }, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    setPdfUrl(url);
    return url;
  };

  const downloadPdf = async () => {
    try {
      const url = pdfUrl || await fetchPdfBlob();
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Venture_Debt_Risk_Report.pdf');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Failed to generate PDF.");
    }
  };

  const viewPdf = async () => {
    try {
      const url = pdfUrl || await fetchPdfBlob();
      window.open(url, '_blank');
    } catch (err) {
      alert("Failed to open PDF.");
    }
  };

  const getRiskBadgeClass = (tier) => {
    if (tier === "Low") return "risk-low";
    if (tier === "Medium") return "risk-medium";
    return "risk-high";
  };

  const getProgressColor = (tier) => {
    if (tier === "Low") return "linear-gradient(90deg, #00e676, #00b35c)";
    if (tier === "Medium") return "linear-gradient(90deg, #ffab00, #cc8900)";
    return "linear-gradient(90deg, #ff5252, #cc4242)";
  };

  return (
    <div className="animate-fadein">
      <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🎯 Risk Predictor</h1>
      <p className="hero-subtitle">Input startup financials to generate a live risk assessment, SHAP explanation, and PDF report.</p>
      <hr />

      {error && <div className="glass-card" style={{ textAlign: 'center', padding: '40px', color: '#ff5252' }}>{error} - Make sure models are trained first.</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        
        {/* Form Inputs */}
        <div style={{ opacity: error ? 0.5 : 1, pointerEvents: error ? 'none' : 'auto' }}>
          <h3>📝 Startup Profile</h3>
          <form className="glass-card" onSubmit={handlePredict} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px' }}>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Monthly Burn ($)</label>
                <input type="number" name="monthly_burn_rate" value={inputs.monthly_burn_rate} onChange={handleChange} 
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Cash Runway (Months)</label>
                <input type="number" name="cash_runway_months" value={inputs.cash_runway_months} onChange={handleChange} 
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>ARR ($)</label>
                <input type="number" name="arr" value={inputs.arr} onChange={handleChange} 
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>MoM Growth (%)</label>
                 <input type="number" step="0.01" name="mom_growth_rate" value={inputs.mom_growth_rate} onChange={handleChange} 
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
               <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Investor Tier</label>
                  <select name="investor_tier" value={inputs.investor_tier} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }}>
                    {["Tier 1", "Tier 2", "Angel"].map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
               </div>
               <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Market Sector</label>
                  <select name="market_sector" value={inputs.market_sector} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }}>
                    {["SaaS", "Fintech", "Healthtech", "E-commerce", "DeepTech"].map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
               </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Last Funding ($)</label>
                <input type="number" name="last_funding_round" value={inputs.last_funding_round} onChange={handleChange} 
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Debt/Equity Ratio</label>
                <input type="number" step="0.1" name="debt_to_equity_ratio" value={inputs.debt_to_equity_ratio} onChange={handleChange} 
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', outline: 'none' }} />
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginTop: '16px' }}>
              <div>
                 <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Founder Exp.</label>
                 <input type="range" name="founder_experience_score" min="0" max="10" step="1" value={inputs.founder_experience_score} onChange={handleChange} style={{ width: '100%', marginTop: '8px' }} />
                 <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--accent-gold)' }}><b>{inputs.founder_experience_score}</b></div>
              </div>
              <div>
                 <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>LTV Ratio</label>
                 <input type="range" name="loan_to_value_ratio" min="0" max="1" step="0.05" value={inputs.loan_to_value_ratio} onChange={handleChange} style={{ width: '100%', marginTop: '8px' }} />
                 <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--accent-gold)' }}><b>{inputs.loan_to_value_ratio.toFixed(2)}</b></div>
              </div>
              <div>
                 <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Warrant Cov.</label>
                 <input type="range" name="warrant_coverage_pct" min="0" max="0.30" step="0.01" value={inputs.warrant_coverage_pct} onChange={handleChange} style={{ width: '100%', marginTop: '8px' }} />
                 <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--accent-gold)' }}><b>{(inputs.warrant_coverage_pct * 100).toFixed(0)}%</b></div>
              </div>
            </div>

            <div className="stButton" style={{ marginTop: '24px' }}>
              <button type="submit" disabled={loading} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {loading ? "Analyzing..." : <><Target size={18} /> Analyze Risk Tier</>}
              </button>
            </div>
          </form>
        </div>

        {/* Prediction Results */}
        <div>
          <h3>🧠 Prediction Results</h3>
          {!result ? (
            <div className="glass-card" style={{ padding: '60px', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem' }}>Fill out the financials and click "Analyze Risk Tier" to see the prediction.</p>
            </div>
          ) : (
            <div className="animate-fadein">
              <div className="glass-card" style={{ textAlign: 'center', padding: '32px 24px', marginBottom: '24px' }}>
                 <p style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '0.85rem', marginBottom: '8px' }}>Predicted Risk Category</p>
                 <div className={`risk-badge ${getRiskBadgeClass(result.predicted_tier)}`} style={{ margin: '16px auto' }}>
                    {result.predicted_tier} Risk
                 </div>
                 <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '16px' }}>Using Model: <b style={{ color: 'var(--text-primary)' }}>{result.model_used}</b></p>
              </div>

              {/* Confidence Scores */}
              <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
                <h4 style={{ margin: '0 0 16px 0', color: 'var(--text-primary)' }}>Confidence Breakdown</h4>
                {["Low", "Medium", "High"].map(tier => {
                  const prob = result.confidence_scores[tier] || 0;
                  return (
                    <div key={tier} className="progress-container">
                      <div className="progress-header">
                        <span className="progress-label">{tier} Risk</span>
                        <span className="progress-value">{(prob * 100).toFixed(1)}%</span>
                      </div>
                      <div className="progress-track" style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <div className="progress-fill" style={{ width: `${prob * 100}%`, background: getProgressColor(tier) }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rationale & SHAP */}
              <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
                 <h4 style={{ margin: '0 0 16px 0', color: 'var(--text-primary)' }}>Analysis Rationale</h4>
                 <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>{result.rationale}</p>
                 
                 <h4 style={{ margin: '24px 0 16px 0', color: 'var(--text-primary)' }}>Why? (SHAP Waterfall)</h4>
                 {result.shap_image_base64 && (
                   <img src={result.shap_image_base64} alt="SHAP Waterfall" style={{ width: '100%', borderRadius: '8px' }} />
                 )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="stDownloadButton">
                  <button onClick={viewPdf} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    👁️ View Report
                  </button>
                </div>
                <div className="stDownloadButton">
                  <button onClick={downloadPdf} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <Download size={18} /> Download PDF
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PredictorPage;
