<div align="center">

# 🌟 AURA — AI-Adaptive Onboarding Engine

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/Frontend-React%2018-blue?logo=react)](https://reactjs.org/)
[![Flask](https://img.shields.io/badge/Backend-Flask-lightgrey?logo=flask)](https://flask.palletsprojects.com/)
[![Firebase](https://img.shields.io/badge/Database-Firebase-orange?logo=firebase)](https://firebase.google.com/)
[![spaCy](https://img.shields.io/badge/NLP-spaCy-09A3D5?logo=spacy)](https://spacy.io/)

**Eliminate redundant training. Accelerate role-specific competency. 100% Local AI.**

[Features](#-key-features) • [Demo](#-demo) • [Architecture](#-system-architecture) • [Setup](#-quick-start) • [Tech Stack](#-tech-stack)

</div>

---

## 📽️ Demo

> 

https://github.com/user-attachments/assets/0aa46193-5aa1-427f-bdeb-38553e046b6e


> **View AURA in action!** Replace the placeholder below with your project's demo video or GIF link.

<div align="center">
  <img src="https://via.placeholder.com/800x450.png?text=AURA+Demo+Video+Placeholder" alt="AURA Demo Video" width="800">
  <p><i>Watch how AURA analyzes a resume and generates a personalized learning pathway in seconds.</i></p>
</div>

---

## 🚀 Key Features

- **🎯 Precision Skill-Gap Analysis**: identifies exact missing competencies between a resume and JD using local NLP.
- **🗺️ Personalized Learning Pathing**: Generates a deterministic, severity-driven roadmap—not a hallucinated LLM guess.
- **📄 Multi-Page PDF Export**: Professional, 4-page analysis reports with SVG charts, salary projections, and Gantt roadmaps.
- **🌓 Universal Theme System**: Stunning Dark and Light modes with high-contrast accessibility across all components.
- **🔐 Secure Session History**: Save, resume, and track learning progress across multiple roles using Firebase integration.
- **💻 100% Local ML Pipeline**: Runs entirely on-device using spaCy and Sentence-Transformers—zero external API dependency.

---

## 🧠 Why AURA?

| Feature | AURA | Traditional Onboarding |
| :--- | :--- | :--- |
| **Personalization** | Individualized based on real skills | One-size-fits-all "check the box" |
| **Speed** | Skips known topics; focuses only on gaps | Slow, repetitive, and boring |
| **Data Privacy** | 100% Local; no data sent to AI companies | Variable / Often Cloud-dependent |
| **Cost** | Zero API costs; runs on standard hardware | High LLM token costs or manual work |

---

## 🏗️ System Architecture

AURA combines a modern React frontend with a robust Python/Flask backend. The core intelligence is a proprietary, deterministic algorithm that maps semantic gaps to a curated catalog of 1,000+ learning modules.

<details>
<summary><b>View Detailed Workflow Diagram</b></summary>

```mermaid
graph TD
    A[User Uploads Resume + JD] --> B[Backend Parser: PDF/Docx to Text]
    B --> C[ML Extractor: spaCy NER + Taxonomy Match]
    C --> D[Gap Scorer: Fuzzy Match + Semantic Search]
    D --> E[Pathway Builder: Severity-based Sorting]
    E --> F[React Dashboard: Interactive Visualization]
    F --> G[PDF Export / History Sync]
```
</details>

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: Vanilla CSS + Tailwind-compatible tokens
- **Graphs**: Recharts (Radial, Bar, Area)
- **PDF**: jsPDF + html2canvas

### Backend
- **Core**: Flask (Python 3.10+)
- **NLP**: spaCy (`en_core_web_md`)
- **Embeddings**: Sentence-Transformers (`all-MiniLM-L6-v2`)
- **Database**: Firebase Admin SDK (Firestore & Auth)

---

## 🚀 Quick Start

### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_md
python app.py
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```


| Criterion | Weight | How AURA Addresses It |
|-----------|--------|-----------------------|
| Technical Sophistication | 20% | Local sentence-transformer embeddings + severity scoring via cosine similarity — real ML, not an API wrapper |
| Grounding & Reliability | 15% | All course recommendations strictly from `catalog.json`; `pathway.py` uses template strings — zero hallucination possible |
| Reasoning Trace | 10% | `generate_reasoning()` output displayed in `ReasoningPanel.jsx` with per-course `why` explanations |
| Product Impact | 10% | `match_score` + gap count + `total_hours` quantifies exact readiness gap and training investment |
| User Experience | 15% | Google OAuth login, analysis history, PDF export, Recharts visualizations, clean React UI |
| Cross-Domain Scalability | 10% | Two live demo profiles: Data Engineer (technical) + Field Operations Technician (non-technical) |
| Communication & Docs | 20% | This README + 5-slide deck + 2–3 min demo video walkthrough |

---

## Team

Built with ❤️ for the IISc Hackathon.

| Member | Role | Ownership |
|--------|------|-----------|
| Member A | Frontend — React UI | `frontend/` |
| Member B | Backend — Flask API + DevOps | `backend/app.py`, `parser.py`, `firestore_client.py`, `catalog.json`, `Dockerfile` |
| Member C | ML Pipeline | `backend/ml/` |

---

> *"Don't train everyone the same. Train everyone for what they actually need."*
