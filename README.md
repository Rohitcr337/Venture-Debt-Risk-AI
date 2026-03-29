# Venture Debt Risk Assessment System

A full-stack, enterprise-grade machine learning platform for assessing startup credit risk in venture debt lending. Designed as an advanced Data Mining & Analysis project, this system leverages Decision Trees, Random Forests, and XGBoost models to predict loan default probabilities based on synthetic startup financial metrics.

## 🚀 Key Features

* **Synthetic Data Engineering Engine**: Dynamically generates robust, patterned datasets (ARR, Runway, Debt/Equity) tailored to 5 major startup market sectors.
* **Algorithmic Risk Profiling**: Uses CART/XGBoost models to classify applicants into `Low`, `Medium`, or `High` risk tiers.
* **SHAP Explainability**: Integrates TreeExplainer to break down the "Black Box" of ML models, offering global Beeswarm insights and local Waterfall charts.
* **Real-time Prediction & Reporting**: Offers an interactive predictor that generates automated, downloadable PDF term sheets containing financial analysis and confidence scores based on model results.
* **Enterprise Dashboard**: A dynamic React/Vite interface featuring a modern "Glassmorphism" UI, dynamic state persistence, and MLOps-style system health telemetry.

## 🛠️ Architecture

* **Backend:** FastAPI (Python), Pandas, Scikit-Learn, XGBoost, SHAP, ReportLab
* **Frontend:** React.js, Vite, Axios, Plotly.js, Lucide-React
* **Design System:** Custom Vanilla CSS with dynamic CSS variable theming (Cyan/Gold, Neon Pink, Emerald).

## 💻 Tech Stack Setup

Ensure you have Python 3.10+ and Node.js v18+ installed.

### 1. Start the FastAPI Backend

The backend engine handles the synthetic data generation, model training, and SHAP calculations.

```bash
# In the root directory, create and activate a virtual environment
python -m venv venv
venv\Scripts\activate   # Windows
# source venv/bin/activate # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Start the server (runs on localhost:8000)
python api/main.py
```

### 2. Start the React Frontend

The frontend provides the interactive EDA (Exploratory Data Analysis) and prediction dashboard.

```bash
# Open a new terminal and navigate to the frontend directory
cd frontend

# Install dependencies
npm install

# Start the Vite development server (runs on localhost:5173)
npm run dev
```

## 📊 Analytics & Insights

The system's core algorithmic insights highlight the critical drivers of startup failure:
1. **Cash Runway Criticality**: Startups failing to maintain >6 months of runway account for vast majority of High Risk predictions.
2. **Founder Efficacy**: Strong founder experience mathematically mitigates aggressive growth penalties in modeling.
3. **Debt Saturation**: Post-Series A companies exceeding a 1.5x D/E ratio trigger non-linear penalty spikes in deeptech domains.

## 📝 License
This project is intended for educational demonstration in data mining, credit modeling, and MLOps workflows.
