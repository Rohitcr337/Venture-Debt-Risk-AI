import DefaultPlot from 'react-plotly.js';
const Plot = DefaultPlot.default || DefaultPlot;

function HomePage({ dataSummary }) {
  if (!dataSummary) {
    return <div style={{ textAlign: 'center', marginTop: '100px', color: '#8890a8' }}>Loading Dashboard Data...</div>;
  }

  const { tier_counts, stats, total_records, total_features, market_sectors } = dataSummary;

  const labels = ["Low", "Medium", "High"];
  const values = [tier_counts["Low"] || 0, tier_counts["Medium"] || 0, tier_counts["High"] || 0];
  const chart_colors = ["#00e676", "#ffab00", "#ff5252"];

  return (
    <>
      <div style={{ textAlign: 'center', padding: '10px 0 15px 0' }}>
        <p className="hero-title" style={{ margin: 0 }}>🏦 Venture Debt Risk Assessment</p>
        <p className="hero-subtitle">Decision Tree Models for Intelligent Credit Risk Classification</p>
      </div>

      <hr style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 20%, rgba(240, 180, 41, 0.1) 50%, rgba(255,255,255,0.06) 80%, transparent 100%)' }} />

      <div style={{ marginBottom: '32px' }}>
        <div className="glass-card-accent" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text-primary)', margin: '0 0 20px 0', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.2rem' }}>💡</span>
            Algorithmic Risk Insights
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            
            <div className="glass-card" style={{ padding: '16px', background: 'rgba(0,0,0,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ padding: '4px 8px', background: 'rgba(255, 82, 82, 0.15)', color: '#ff5252', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>PRIMARY DRIVER</span>
              </div>
              <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)', fontSize: '0.95rem' }}>Cash Runway Criticality</h4>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                Startups maintaining less than 6 months of cash runway account for the overwhelming majority of <span style={{ color: '#ff5252' }}>High Risk</span> classifications, regardless of investor backing.
              </p>
            </div>
            
            <div className="glass-card" style={{ padding: '16px', background: 'rgba(0,0,0,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ padding: '4px 8px', background: 'rgba(0, 212, 255, 0.15)', color: 'var(--accent-cyan)', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>MITIGATION FACTOR</span>
              </div>
              <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)', fontSize: '0.95rem' }}>Founder Impact</h4>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                High Founder Experience scores (8+) heavily influence the decision tree algorithms to override poor growth metrics, mathematically reducing probability of default.
              </p>
            </div>

            <div className="glass-card" style={{ padding: '16px', background: 'rgba(0,0,0,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ padding: '4px 8px', background: 'rgba(240, 180, 41, 0.15)', color: 'var(--accent-gold)', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>PORTFOLIO EXPOSURE</span>
              </div>
              <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)', fontSize: '0.95rem' }}>Debt Saturation</h4>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                Debt-to-Equity ratios exceeding 1.5x create aggressive, non-linear spikes in model risk weighting, particularly within the deeptech and hardware sectors.
              </p>
            </div>

          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '32px' }}>
        <div data-testid="stMetric" className="animate-fadein-delay-1">
          <label>Total Records</label>
          <div data-testid="stMetricValue">{total_records.toLocaleString()}</div>
        </div>
        <div data-testid="stMetric" className="animate-fadein-delay-2">
          <label>Features</label>
          <div data-testid="stMetricValue">{total_features}</div>
        </div>
        <div data-testid="stMetric" className="animate-fadein-delay-3">
          <label>Market Sectors</label>
          <div data-testid="stMetricValue">{market_sectors}</div>
        </div>
        <div data-testid="stMetric" className="animate-fadein-delay-4">
          <label>Risk Tiers</label>
          <div data-testid="stMetricValue">3</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '32px' }}>
        <div>
          <h3>🎯 Risk Tier Distribution</h3>
          <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
            <Plot
              data={[{
                type: 'pie',
                labels: labels,
                values: values,
                hole: 0.6,
                marker: { colors: chart_colors, line: { color: "#06091f", width: 3 } },
                textfont: { size: 14, color: "white", family: "Inter" },
                textinfo: "label+percent",
                hovertemplate: "<b>%{label}</b><br>Count: %{value}<br>Percentage: %{percent}<extra></extra>"
              }]}
              layout={{
                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(0,0,0,0)",
                font: { color: "#e8ecf4", family: "Inter" },
                showlegend: true,
                legend: { orientation: "h", yanchor: "bottom", y: -0.15, xanchor: "center", x: 0.5, font: { size: 13, color: "#8892b0" } },
                height: 420,
                margin: { t: 20, b: 40, l: 20, r: 20 },
                annotations: [{
                  text: `<b>${total_records}</b><br><span style='font-size:12px'>Startups</span>`,
                  x: 0.5, y: 0.5, font: { size: 20, color: "#f0b429", family: "JetBrains Mono" }, showarrow: false
                }]
              }}
              style={{ width: '100%', height: '100%' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

        <div>
          <h3>📊 Key Statistics</h3>
          {stats.map((stat, i) => (
            <div key={i} className="glass-card animate-fadein" style={{ padding: '18px 22px', marginBottom: '12px', animationDelay: `${0.1 + i * 0.1}s` }}>
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default HomePage;
