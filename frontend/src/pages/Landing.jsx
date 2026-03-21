import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Landing() {
  const navigate = useNavigate();

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Sora:wght@300;400;600;700&display=swap');

    :root {
      --bg: var(--bg-primary);
      --cyan: var(--accent-color);
      --teal: #22e5c8;
      --sky: #0ea5e9;
      --text: var(--text-primary);
      --text-muted: var(--text-secondary);
      --glass-bg: var(--hover-bg);
      --glass-border: var(--border-color);
      --glass-border-hover: var(--accent-glow);
      --font-body: 'Sora', sans-serif;
      --font-serif: 'DM Serif Display', serif;
    }

    .landing-wrapper {
      background-color: var(--bg);
      color: var(--text);
      font-family: var(--font-body);
      line-height: 1.6;
      min-height: 100vh;
      width: 100%;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* Animation Sequence for AURA Letters */
    .aura-logo { display: flex; font-size: 20px; font-weight: 800; letter-spacing: 1px; }
    .letter { color: rgba(232,244,255,0.28); transition: text-shadow 0.3s; animation: sequentialGlow 3.2s infinite; }
    
    @keyframes sequentialGlow {
      0%, 25% { color: var(--cyan); text-shadow: 0 0 12px var(--cyan), 0 0 28px rgba(0,212,255,0.5); }
      25.1%, 100% { color: rgba(232,244,255,0.28); text-shadow: none; }
    }
    .letter-u { animation-delay: 0.8s; }
    .letter-r { animation-delay: 1.6s; }
    .letter-a2 { animation-delay: 2.4s; }

    /* Sticky Navbar */
    .navbar {
      position: sticky; top: 0; z-index: 100;
      backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--border-color);
      background: var(--overlay-bg);
      padding: 14px 0;
    }
    .nav-inner { display: flex; justify-content: space-between; align-items: center; }
    
    .nav-left { display: flex; align-items: center; gap: 12px; }
    .logo-square { width: 34px; height: 34px; border-radius: 8px; background: var(--gradient-text); display: flex; align-items: center; justify-content: center; color: var(--bg-primary); font-weight: 800; font-size: 18px; }

    .nav-links { display: flex; gap: 24px; align-items: center; }
    .nav-links a { font-size: 13px; font-weight: 600; color: var(--text-muted); cursor: pointer; transition: color 0.2s; }
    .nav-links a:hover { color: var(--text); }

    .btn { cursor: pointer; border-radius: 10px; font-weight: 700; font-family: var(--font-body); transition: all 0.3s; border: none; display: inline-flex; align-items: center; justify-content: center; }
    .btn-cyan { background: var(--cyan); color: #05111f; padding: 10px 22px; font-size: 14px; }
    .btn-cyan:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,212,255,0.3); }
    .btn-ghost { background: transparent; border: 1px solid var(--glass-border-hover); color: var(--text-muted); padding: 10px 22px; font-size: 14px; margin-right: 12px; }
    .btn-ghost:hover { border-color: var(--cyan); color: var(--cyan); }

    /* Hero */
    .hero { padding: 100px 0; display: grid; grid-template-columns: 1fr 1.1fr; gap: 60px; align-items: center; }
    @media (max-width: 900px) { .hero { grid-template-columns: 1fr; text-align: center; } .hero-left { order: 2; } .hero-right { order: 1; } }
    
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--cyan); font-weight: 700; display: inline-block; margin-bottom: 20px; }
    .h1-serif { font-family: var(--font-serif); font-size: 50px; line-height: 1.1; margin-bottom: 16px; }
    .p-muted { color: var(--text-muted); font-size: 18px; margin-bottom: 24px; }
    .hero-trust { display: flex; align-items: center; gap: 12px; margin-top: 40px; }
    .avatars { display: flex; }
    .avatars div { width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--bg); margin-left: -10px; background: #1e293b; color: white; display: flex; align-items: center; justify-content: center; font-size: 10px; }
    .avatars div:first-child { margin-left: 0; }

    /* Mockup */
    .mockup { background: var(--glass-bg); border: 1px solid var(--glass-border); border-radius: 16px; overflow: hidden; box-shadow: 0 40px 80px rgba(0,0,0,0.4); }
    .mock-chrome { background: rgba(255,255,255,0.02); padding: 12px; display: flex; gap: 8px; border-bottom: 1px solid var(--glass-border); }
    .dot { width: 8px; height: 8px; border-radius: 50%; }
    .dot-r { background: #ff5f56; } .dot-y { background: #ffbd2e; } .dot-g { background: #27c93f; }
    .mock-body { padding: 30px; }
    .score-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .ring { width: 56px; height: 56px; border-radius: 50%; border: 4px solid var(--cyan); display: flex; align-items: center; justify-content: center; font-weight: 800; color: var(--cyan); font-size: 14px; }
    
    /* Logos */
    .tech-logos { border-top: 1px solid var(--glass-border); border-bottom: 1px solid var(--glass-border); padding: 40px 0; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 30px; opacity: 0.4; font-weight: 700; font-size: 15px; }

    /* Stats */
    .stats-strip { padding: 80px 0; display: grid; grid-template-columns: repeat(4, 1fr); text-align: center; }
    .stat-cell { border-right: 1px solid var(--glass-border); }
    .stat-cell:last-child { border-right: none; }
    .stat-num { font-family: var(--font-serif); font-size: 38px; color: var(--text); }
    .stat-label { font-size: 12px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); opacity: 0.8; }

    /* Acronym */
    .acr-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; padding-bottom: 100px; }
    .acr-card { background: var(--glass-bg); border: 1px solid var(--glass-border); border-radius: 15px; padding: 32px 24px; text-align: center; transition: 0.3s; }
    .acr-card:hover { transform: translateY(-3px); border-color: var(--glass-border-hover); }
    .acr-letter { font-family: var(--font-serif); font-size: 56px; color: var(--cyan); margin-bottom: 12px; }

    /* How it works */
    .hiw-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; position: relative; margin: 60px 0 100px; }
    .hiw-card { background: var(--glass-bg); border: 1px solid var(--glass-border); border-radius: 15px; padding: 40px; }
    .hiw-num { font-family: var(--font-serif); font-size: 44px; color: rgba(255,255,255,0.06); margin-bottom: 16px; }
    .hiw-arrow { position: absolute; height: 32px; width: 32px; border: 1px solid var(--cyan); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--cyan); background: var(--bg); top: 50%; transform: translate(-50%, -50%); z-index: 2; }

    /* Features */
    .feat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-bottom: 120px; }
    .feat-card { background: var(--glass-bg); border: 1px solid var(--glass-border); border-radius: 15px; padding: 32px; display: flex; flex-direction: column; }
    .feat-icon { width: 44px; height: 44px; border-radius: 12px; background: rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: center; margin-bottom: 20px; color: var(--cyan); }
    .feat-tag { font-size: 10px; text-transform: uppercase; font-weight: 800; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 16px; margin-top: auto; display: flex; align-items: center; gap: 6px; }
    .dot-feat { width: 8px; height: 8px; border-radius: 50%; }

    /* CTA Section */
    .cta-box { border: 1px solid var(--cyan); border-radius: 20px; padding: 80px 40px; text-align: center; margin-bottom: 120px; background: rgba(0,212,255,0.02); }

    /* Footer */
    .footer { border-top: 1px solid var(--glass-border); padding: 60px 0; display: flex; justify-content: space-between; align-items: center; color: var(--text-muted); font-size: 13px; }
  `;

  return (
    <div className="landing-wrapper">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      {/* NAVBAR */}
      <nav className="navbar">
        <div className="container nav-inner">
          <div className="nav-left">
            <div className="logo-square">A</div>
            <div>
              <div className="aura-logo">
                <span className="letter letter-a">A</span>
                <span className="letter letter-u">U</span>
                <span className="letter letter-r">R</span>
                <span className="letter letter-a2">A</span>
              </div>
              <div style={{ fontSize: 9, color: 'var(--text-muted)', letterSpacing: 0.5, marginTop: -2 }}>Adaptive User Role Assistant</div>
            </div>
          </div>
          <div className="nav-links">
            <a>Features</a>
            <a>How it works</a>
            <a>Roadmaps</a>
            <a>About</a>
          </div>
          <div className="nav-right">
            <button className="btn btn-ghost" onClick={() => navigate('/login')}>Sign in</button>
            <button className="btn btn-cyan" onClick={() => navigate('/dashboard')}>Get started free</button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="container hero">
        <div className="hero-left">
          <span className="eyebrow">Adaptive · Intelligent · Personalized</span>
          <h1 className="h1-serif">Know your gaps.<br/><span style={{ fontStyle: 'italic', color: 'var(--cyan)' }}>Own your career.</span></h1>
          <p className="p-muted" style={{ fontWeight: 300 }}>No guessing. Just clarity.</p>
          <p style={{ maxWidth: 480, marginBottom: 40 }}>AURA uses deep NLP to map your resume against target roles, identifying missing technical skills and building a precise 1-click learning pathway.</p>
          <div>
            <button className="btn btn-cyan" style={{ padding: '14px 28px' }} onClick={() => navigate('/dashboard')}>Analyze my profile</button>
            <button className="btn btn-ghost" style={{ padding: '14px 28px', marginLeft: 16 }} onClick={() => navigate('/login')}>Sign in &rarr;</button>
          </div>
          <div className="hero-trust" style={{ gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e' }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>NLP-Powered Analysis</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--cyan)' }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Personalized Pathways</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Real-time Gap Detection</span>
            </div>
          </div>
        </div>

        <div className="hero-right">
          <div className="mockup">
            <div className="mock-chrome">
              <div className="dot dot-r"></div>
              <div className="dot dot-y"></div>
              <div className="dot dot-g"></div>
              <div style={{ flex: 1, background: 'rgba(0,0,0,0.2)', height: 20, borderRadius: 4 }}></div>
            </div>
            <div className="mock-body">
              <div className="score-row">
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>Your Role · <span style={{ color: 'var(--cyan)' }}>Analysis</span></div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>AI-Powered Skill Match</div>
                </div>
                <div className="ring">—</div>
              </div>
              <div style={{ height: 8, display: 'flex', borderRadius: 4, overflow: 'hidden', marginBottom: 20 }}>
                <div style={{ width: '45%', background: '#22c55e' }}></div>
                <div style={{ width: '30%', background: '#f59e0b' }}></div>
                <div style={{ width: '25%', background: '#ef4444' }}></div>
              </div>
              {/* Skill match categories */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 20 }}>
                <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, padding: '10px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#10b981' }}>✓</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Strong Skills</div>
                </div>
                <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 8, padding: '10px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#f59e0b' }}>⚡</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Partial Gaps</div>
                </div>
                <div style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 8, padding: '10px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#f87171' }}>✕</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Missing Skills</div>
                </div>
              </div>
              {/* Pathway preview */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                <div style={{ fontSize: 10, color: 'var(--cyan)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Generated Learning Path</div>
                {['Resume parsed → Skills extracted', 'Gap analysis → Priority ranked', 'Pathway built → Resources mapped'].map((step, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: i === 0 ? 'var(--cyan)' : i === 1 ? 'var(--teal)' : 'var(--sky)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, color: '#080e1a', flexShrink: 0 }}>{i + 1}</div>
                    <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)' }}>{step}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TECH LOGOS */}
      <section className="container">
        <div className="tech-logos">
          <span>PYTHON</span> <span>SPACY NLP</span> <span>SENTENCE TRANSFORMERS</span> <span>FIREBASE</span> <span>REACT</span> <span>ROADMAP.SH</span>
        </div>
      </section>

      {/* STATS STRIP */}
      <section className="container stats-strip">
        <div className="stat-cell">
          <div className="stat-num">3<span style={{ color: 'var(--cyan)' }}>s</span></div>
          <div className="stat-label">Analysis Speed</div>
        </div>
        <div className="stat-cell">
          <div className="stat-num">NLP<span style={{ color: 'var(--cyan)' }}>²</span></div>
          <div className="stat-label">Dual-Engine Extraction</div>
        </div>
        <div className="stat-cell">
          <div className="stat-num">1<span style={{ color: 'var(--cyan)' }}>-click</span></div>
          <div className="stat-label">Pathway Generation</div>
        </div>
        <div className="stat-cell">
          <div className="stat-num">∞<span style={{ color: 'var(--cyan)' }}></span></div>
          <div className="stat-label">Roles Supported</div>
        </div>
      </section>

      {/* ACRONYM */}
      <section className="container">
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <span className="eyebrow">The Foundation</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 36 }}>Core Architecture</h2>
        </div>
        <div className="acr-grid">
          {[
            { l: 'A', w: 'Adaptive', d: 'Personalized pathways that evolve uniquely based on your specific background.' },
            { l: 'U', w: 'User', d: 'Human-centric design prioritizing clarity and actionable next steps.' },
            { l: 'R', w: 'Role', d: 'Strict alignment with real-world industry standards and job descriptions.' },
            { l: 'A', w: 'Assistant', d: 'Intelligent AI guidance powered by industry-leading NLP engines.' },
          ].map((item, idx) => (
            <div className="acr-card" key={idx}>
              <div className="acr-letter">{item.l}</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{item.w}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container" style={{ paddingBottom: 100 }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <span className="eyebrow">Workflow</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 36 }}>Three steps to your roadmap</h2>
        </div>
        <div className="hiw-grid">
          <div className="hiw-arrow" style={{ left: '33.33%' }}>→</div>
          <div className="hiw-arrow" style={{ left: '66.66%' }}>→</div>
          <div className="hiw-card">
            <div className="hiw-num">01</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Upload Resume</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Drag in your latest PDF. Our engine extracts your core stack in seconds.</div>
          </div>
          <div className="hiw-card">
            <div className="hiw-num">02</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Paste Job Description</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Enter the target JD or select from our library of tech-centric templates.</div>
          </div>
          <div className="hiw-card">
            <div className="hiw-num">03</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Get Learning Pathway</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Receive your deep analysis and a structured, prioritized study plan.</div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="container feat-grid">
        {[
          { t: 'Smart Skill Extraction', d: 'Advanced parsing logic to identify latent skills from experience text.', s: 'SpaCy NLP', c: 'var(--cyan)' },
          { t: 'Semantic Gap Analysis', d: 'Vector similarity mapping to detect missing competencies.', s: 'Sentence Transformers', c: 'var(--teal)' },
          { t: 'Personalized Pathway', d: 'Deterministic learning maps generated from vetted skill roadmaps.', s: 'roadmap.sh', c: 'var(--sky)' },
          { t: 'Progress Tracking', d: 'Interactive checkboxes to monitor your growth over time.', s: 'Firestore', c: '#10b981' },
          { t: 'Secure Auth + History', d: 'Maintain a history of your past analyses across sessions.', s: 'Firebase Auth', c: '#f59e0b' },
          { t: '35+ Sample JDs', d: 'Templates across frontend, backend, data, and devops engineering.', s: 'Templates', c: '#f87171' },
        ].map((f, i) => (
          <div className="feat-card" key={i}>
            <div className="feat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{f.t}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>{f.d}</div>
            <div className="feat-tag">
              <div className="dot-feat" style={{ background: f.c }}></div> {f.s}
            </div>
          </div>
        ))}
      </section>

      {/* CTA SECTION */}
      <section className="container">
        <div className="cta-box">
          <span className="eyebrow" style={{ color: 'var(--text-muted)', fontSize: 10 }}>Upload Resume · Paste JD · Get Results</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 44, marginTop: 16, marginBottom: 16 }}>Ready to close the gap?</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 18, marginBottom: 40 }}>Upload your resume, paste a job description, and get an AI-powered skill gap analysis in seconds.</p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button className="btn btn-cyan" style={{ padding: '14px 28px' }} onClick={() => navigate('/dashboard')}>Analyze my profile</button>
            <button className="btn btn-ghost" style={{ padding: '14px 28px', marginLeft: 16 }} onClick={() => navigate('/login')}>Sign in &rarr;</button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="container footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="aura-logo" style={{ fontSize: 16 }}>
            <span className="letter letter-a">A</span>
            <span className="letter letter-u">U</span>
            <span className="letter letter-r">R</span>
            <span className="letter letter-a2">A</span>
          </div>
          <span style={{ fontSize: 12 }}>© 2026 AURA. AI-Powered Career Intelligence.</span>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
          <a>GitHub</a> <a>Privacy</a> <a>Contact</a>
        </div>
      </footer>
    </div>
  );
}
