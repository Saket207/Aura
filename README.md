# AURA

Upload a resume and a job description. AURA finds the skills you are missing and builds a learning roadmap for just those, so nobody sits through training they don't need.

## Demo

https://github.com/user-attachments/assets/0aa46193-5aa1-427f-bdeb-38553e046b6e

## What it does

- Reads resumes and job descriptions in PDF or Word.
- Gives a match score and ranks each missing skill by how big the gap is.
- Builds a learning path in that order, with a link and a reason for every step.
- Exports the full analysis as a PDF.
- Saves past analyses, so you can come back to them.

## How it works

```mermaid
graph LR
    A[Resume + job description] --> B[Extract text]
    B --> C[Find skills with spaCy]
    C --> D[Score gaps]
    D --> E[Order the learning path]
    E --> F[Dashboard and PDF]
```

Skills are compared with fuzzy matching and Sentence-Transformers embeddings, then matched to a knowledge base of about 7,000 topics from developer roadmaps. The path comes from fixed rules, not a chatbot, so the same input always gives the same result. The models run on your own machine, with no paid AI API.

## Built with

| Part | Tools |
| --- | --- |
| Website | React 18, Vite, Tailwind CSS, Recharts, jsPDF |
| Server | Python, Flask |
| Language models | spaCy `en_core_web_md`, Sentence-Transformers `all-MiniLM-L6-v2` |
| Login and history | Firebase |

## Run it

**Server**

```bash
git clone https://github.com/Saket207/Aura.git
cd Aura/backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_md
python app.py
```

**Website**, in a second terminal

```bash
cd Aura/frontend
npm install
npm run dev
```

Set `VITE_BACKEND_URL=http://localhost:5000` and your `VITE_FIREBASE_*` keys in `frontend/.env`. Without a Firebase service account, the server saves history to a local file.

Built by a student team for the IISc Hackathon.
