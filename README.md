# 🛡️ AeroShield AI — GenAI Smog Navigator & Clean Air Assistant

> **A GenAI-powered intelligent platform that helps families and communities navigate severe winter smog and urban air pollution through atmospheric inversion modeling, low-emission daily routines, low-cost indoor air quality hacks, sustainable heating alternatives, and direct mathematical impact quantification.**

---

## 🌟 Executive Summary

During winter months in urban centers across the world (Delhi NCR, Lahore, Beijing, Salt Lake Valley, London), atmospheric **temperature inversions** create a dense, cold thermal lid near the ground. Nocturnal radiative cooling collapses the **Planetary Boundary Layer (PBL)** to under 150 meters, trapping vehicular exhaust, biomass burning smoke, and industrial particulate matter into hazardous concentrations (**AQI 400–500+ / PM2.5 > 350 µg/m³**).

Families and communities face severe health threats, particularly children (whose respiratory rate per unit mass is 2.5× higher), elderly individuals, and people with asthma or COPD. Traditional weather and air apps report static, terrifying numbers without offering **timing-specific, actionable guidance**.

**AeroShield AI** bridges this critical gap by fusing **Google Gemini 2.5** and an **Edge Environmental Intelligence Engine** with real atmospheric aerodynamics physics to provide:
1. **Hyperlocal Inversion Forecasting & Safe Flush Windows**
2. **Personalized Low-Emission Daily Routines**
3. **Corsi-Rosenthal Box DIY Clean Air Engineering ($35 DIY vs $320 Commercial)**
4. **Direct Impact Quantification (Berkeley Earth Cigarette Equivalents & Inhaled Soot Spared)**
5. **Community Smog Defense Grid & Clean Air Havens**

---

## 🎬 Video Submission

As per competition guidelines, a broadcast-quality **1080p Full HD presentation video** has been rendered and saved:
- **Project Directory:** [`/home/rishabh/Projects/AeroShield-AI/AeroShield_AI_Submission_Demo.mp4`](file:///home/rishabh/Projects/AeroShield-AI/AeroShield_AI_Submission_Demo.mp4)
- **Standard Submission Location:** [`/home/rishabh/Videos/AeroShield_AI_Submission_Demo.mp4`](file:///home/rishabh/Videos/AeroShield_AI_Submission_Demo.mp4)
- **Resolution:** `1920x1080` @ 30 FPS
- **Audio:** Custom procedural harmonic synthesizer soundtrack
- **Features Highlighted:** Real UI walkthrough across all 6 modules, live CADR simulations, inversion layer graph, GenAI assistant interaction, and quantifiable health impact ledger.

---

## 🚀 Key Features & Modules

### 1. Atmospheric Boundary Layer & Inversion Matrix
- **Diurnal PBL Height Simulation:** Visualizes how the boundary layer drops to 120m at dawn and rises to 1,100m in the afternoon due to solar insolation.
- **The Safe Flush Pulse:** Pinpoints the precise 15-minute cross-ventilation window (typically **13:30 – 15:30**) when indoor CO2 and VOCs can be flushed out without suffering the 400+ µg/m³ particulate spikes of morning air.

### 2. GenAI Family Smog Assistant (Gemini 2.5 + Edge AI)
- **Multi-Modal Family Vulnerability Profiling:** Integrates household parameters (infants, children, elderly, asthmatics, daily commute style, home heating type).
- **Dual Neural & Edge Architecture:** When an active Gemini API key is configured, queries **Gemini 2.5 Flash** with custom environmental prompts. If offline or during disaster network outages, seamlessly falls back to the **Edge Environmental AI Engine** with zero downtime or degradation.
- **Action Cards & Protocols:** Supplies instant protocol cards (Pediatric Asthma Emergency, Window Sealing Hacks, Clean Haven Creation).

### 3. Inversion-Synchronized Daily Routine Engine
- **Dawn Inversion Lockdown (06:00 – 08:30):** Cancels high-exertion outdoor exercise; keeps vulnerable family members in sealed bedrooms.
- **Morning Rush Strategy (08:30 – 11:30):** Vehicle cabin air recirculation advice (82% PM2.5 reduction), damp micro-fiber wet-mopping (prevents dust resuspension).
- **Solar Lift Window (11:30 – 15:30):** Optimal window for 15-minute air exchange pulse and essential outdoor errands.
- **Pre-Twilight Sealing (15:30 – 18:30):** Kitchen exhaust pressure management and sealing against twilight subsidence.
- **Nighttime Inversion Shield (18:30 – 23:00):** Saline nasal flushes, zero-combustion heating (electric radiant / oil-filled radiators), and whisper-quiet bedroom filtration.

### 4. Corsi-Rosenthal Box & IAQ Simulator
- **Interactive CADR Physics Calculator:**
  $$\text{CADR} = Q_{\text{fan}} \times \eta_{\text{filter}} \times \delta_{\text{pressure}}$$
  Computes Clean Air Delivery Rate (CFM and m³/h), Air Changes per Hour (ACH), and time to 80% particle decontamination.
- **The Shroud Hack:** Explains how adding a simple cardboard donut shroud with a 14" center cutout eliminates fan tip backdraft, delivering **+18% to +22% additional clean airflow** for zero cost.
- **Economic Accessibility:** Compares a **$35 DIY C-R Box** (450 CFM) against a **$320 commercial HEPA unit** ($261 family savings).

### 5. Direct Impact & Personal Lung Shield Ledger
- **Berkeley Earth Scientific Equivalence:**
  $$\text{Cigarettes Avoided} = \frac{\text{Integrated Baseline Exposure} - \text{Mitigated Exposure}}{22.0\ \mu\text{g/m}^3}$$
- **Toxic Soot Spared:** Computes exact milligrams of deep alveolar soot prevented from entering lungs.
- **Carbon Footprint Avoided:** Measures kg CO2e saved by transitioning from coal/wood angithis or kerosene heaters to electric heat pumps and clean transit.
- **Vulnerability Score Reduction:** Visualizes percentage drop in acute respiratory crisis probability.

### 6. Community Action Grid & Clean Air Havens
- **Verified Public Clean Air Shelters:** Directory of public libraries, community halls, and civic centers equipped with commercial HEPA or high-flow C-R arrays.
- **Citizen Smog Watch:** Crowdsourced neighborhood reporting system to log and dispatch municipal action against illegal biomass burning and heavy diesel idling.
- **Collective Impact Metrics:** Aggregates neighborhood-wide PM2.5 avoidance and pledged household participation.

---

## 🛠️ Architecture & Tech Stack

```mermaid
flowchart TD
    A["User / Family Web Interface\n(HTML5 / Tailwind CSS / Vanilla JS / Canvas)"] --> B["FastAPI Backend Server\n(Python 3.13 / Uvicorn)"]
    
    subgraph Engine ["AeroShield Intelligence Core"]
        B --> C{"AI Router"}
        C -->|"API Key Present & Online"| D["Google Gemini 2.5 Flash\n(Cloud Neural Engine)"]
        C -->|"Offline / Resilient Fallback"| E["Edge Environmental AI\n(Domain Expert System)"]
        B --> F["Smog Physics & Inversion Engine\n(PBL Boundary Layer & CADR Math)"]
        B --> G["Health Impact & Toxicology Ledger\n(Berkeley Earth & Carbon Modeling)"]
    end
    
    subgraph Data ["Location & Community Grid"]
        B --> H["Hyperlocal Urban Profiles\n(Delhi, Lahore, Beijing, Salt Lake, London)"]
        B --> I["Community Smog Alerts & Shelters Database"]
    end
```

- **Frontend:** Single Page Application (SPA), Vanilla ES6 JavaScript, HTML5 Canvas 2D rendering, Responsive CSS glassmorphism, Zero node_modules client build required.
- **Backend:** FastAPI, Python 3.13, Pydantic, Uvicorn.
- **GenAI:** `google-genai` Python SDK (Gemini 2.5 Flash) + Built-in Rule-Based Edge Environmental AI.
- **Physics Models:** Atmospheric Boundary Layer diurnal simulation, Well-Mixed Indoor Box Aerodynamics, Berkeley Earth Inhaled Particulate Model.
- **Video Production:** FFmpeg 7.1, Pillow, Headless Firefox browser automation, Procedural Harmonic Audio Synthesis.

---

## ⚡ Quickstart & Running Locally

### 1. Launch the Application
```bash
cd /home/rishabh/Projects/AeroShield-AI
./run.sh
```
Or directly via Python:
```bash
cd /home/rishabh/Projects/AeroShield-AI/backend
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Access the Web App
Open your browser and navigate to:
```
http://localhost:8000
```

### 3. Re-Generate the Video (Optional)
To regenerate the 1080p submission presentation video:
```bash
python3 /home/rishabh/Projects/AeroShield-AI/video_generator/generate_video.py
```

---

## 📄 License & Attribution
Developed for the Winter Smog & Community Resilience AI Challenge. Built with Google Gemini and open environmental science research.
