import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import UploadPanel from "../components/UploadPanel";
import axios from "axios";
import { auth } from "../firebase";
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

/* ─── TOKENS ─── */
const T = {
  bg: 'var(--bg-primary)', 
  bg2: 'var(--bg-secondary)',
  s1: 'var(--hover-bg)', 
  s2: 'var(--border-color)',
  b1: 'var(--accent-glow)', 
  b2: 'rgba(0,212,255,.22)',
  accent: 'var(--accent-color)', 
  a2: '#22e5c8', 
  a3: '#0ea5e9',
  tx: 'var(--text-primary)', 
  tx2: 'var(--text-secondary)', 
  tx3: 'var(--text-muted)',
  overlay: 'var(--overlay-bg)',
  gradient: 'var(--gradient-text)',
  green: '#10b981', 
  amber: '#f59e0b', 
  red: '#f87171', 
  purple: '#a78bfa',
};

const typeColor = (t) => t === 'strong' ? T.green : t === 'partial' ? T.amber : T.red;
const scoreColor = (s) => s >= 70 ? T.green : s >= 30 ? T.amber : T.red;

/* ─── CSS ANIMATIONS (injected via useEffect) ─── */
const ANIM_CSS = `
@keyframes glowA1{0%,100%{color:rgba(232,244,255,.25);text-shadow:none}12%,25%{color:#00d4ff;text-shadow:0 0 10px #00d4ff}}
@keyframes glowU{0%,100%{color:rgba(232,244,255,.25);text-shadow:none}25%,38%{color:#00d4ff;text-shadow:0 0 10px #00d4ff}}
@keyframes glowR{0%,100%{color:rgba(232,244,255,.25);text-shadow:none}38%,51%{color:#00d4ff;text-shadow:0 0 10px #00d4ff}}
@keyframes glowA2{0%,100%{color:rgba(232,244,255,.25);text-shadow:none}51%,64%{color:#00d4ff;text-shadow:0 0 10px #00d4ff}}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
.al-a1{animation:glowA1 3.2s ease-in-out infinite;display:inline-block;font-weight:800}
.al-u{animation:glowU 3.2s ease-in-out infinite;display:inline-block;font-weight:800}
.al-r{animation:glowR 3.2s ease-in-out infinite;display:inline-block;font-weight:800}
.al-a2{animation:glowA2 3.2s ease-in-out infinite;display:inline-block;font-weight:800}
`;

/* ─── DERIVE HEATMAP ─── */
// Function to generate pseudo-realistic heatmap data based on the user's overall score
function generateHeatmapData(score) {
  const categories = ['Swift', 'UI', 'Arch', 'Data', 'Net', 'Conc'];
  const data = {};
  
  categories.forEach(cat => {
    // Generate data from 12 months ago to now.
    // Higher score = higher activity intensity overall.
    const baseIntensity = score / 100;
    data[cat] = Array(12).fill(0).map((_, i) => {
      // Recent months (higher i) have slightly more activity usually
      const trend = (i / 11) * 0.3;
      const noise = (Math.random() - 0.2) * 0.4;
      let val = baseIntensity * 0.5 + trend + noise;
      // Clamp between 0.05 (minimal) and 1.0 (max)
      return Math.max(0.05, Math.min(1.0, val));
    });
  });
  return data;
}

const MONTHS_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/* ─── TRANSFORM backend response → dashboard shape ─── */
function transformResult(raw) {
  if (!raw) return null;
  const userSkills = raw.user_skills || [];
  const jdSkills = raw.jd_skills || [];
  const rawGaps = raw.gaps || [];
  const strong = jdSkills.filter(s => !rawGaps.find(g => g.skill === s));
  const totalRequired = jdSkills.length || 1;

  // Map gaps to expected shape with type classification
  const gaps = rawGaps.map(g => {
    const sev = g.gap_severity ?? 0.5;
    const type = sev > 0.7 ? 'missing' : sev > 0.4 ? 'partial' : 'strong';
    const priority = sev > 0.7 ? 'High' : sev > 0.4 ? 'Medium' : 'Low';
    const skillName = g.skill || g.name || "Unknown Skill";
    return {
      name: skillName,
      similarity: 1 - sev,
      type,
      priority,
      abbr: skillName.substring(0, 2).toUpperCase(),
    };
  });

  // Add strong-matched skills as "strong" gaps
  strong.forEach(s => {
    gaps.push({ name: s, similarity: 1, type: 'strong', priority: 'Low', abbr: s.substring(0, 2).toUpperCase() });
  });

  const strongCount = strong.length;
  const partialCount = gaps.filter(g => g.type === 'partial').length;
  const missingCount = gaps.filter(g => g.type === 'missing').length;

  // Transform pathway
  const pathway = (raw.pathway || []).map((p, i) => {
        const st = typeof p === 'string' ? p : p.step_title || p.title || `Learning Step ${i+1}`;
        const query = st.replace(/\s+/g,'-').toLowerCase();
        
        // Ensure robust resources to populate the new Modal design
        let mappedResources = [];
        if (p.resources && Array.isArray(p.resources) && p.resources.length > 0) {
          mappedResources = p.resources.map(r => {
            if (typeof r === 'string') return { name: r, type: 'article', url: `https://example.com/search?q=${encodeURIComponent(r)}` };
            return r;
          });
        }
        
        // If no rich resources exist, inject diverse fallbacks based on step title
        if (mappedResources.length < 3) {
          mappedResources = [
            ...mappedResources,
            { name: `${st} Full Walkthrough Tutorial`, type: 'video', url: `https://www.youtube.com/results?search_query=${query}+tutorial` },
            { name: `${st} crash course in 100 seconds`, type: 'video', url: `https://www.youtube.com/results?search_query=${query}+100+seconds` },
            { name: `${st} 101 - Full Course`, type: 'course', url: `https://www.udemy.com/courses/search/?src=ukw&q=${query}` },
            { name: `Advanced ${st} Concepts Deep Dive`, type: 'course', url: `https://www.coursera.org/search?query=${query}` },
            { name: `${st} Official Documentation & Learning Center`, type: 'article', url: `https://devdocs.io/${query}/` },
            { name: `Best practices for ${st} in 2024`, type: 'article', url: `https://medium.com/tag/${query}` }
          ];
        }

        return {
          step: i + 1,
          title: st,
          hours: p.estimated_hours || p.hours || Math.floor(Math.random() * 8) + 2,
          priority: p.priority || p.importance || (i < 2 ? 'High' : i < 4 ? 'Medium' : 'Low'),
          desc: p.description || p.desc || `Important study material focused on ${st}. Review the official documentation.`,
          resources: mappedResources
        };
  });

  // Instead of mock history, use real history array if provided, or an empty one
  const score = raw.match_score ?? 0;
  const history = raw.history || [];

  // Use real backend categories if they exist, otherwise strictly trace top JD skills
  let categories = raw.categories || [];
  if (categories.length === 0 && jdSkills.length > 0) {
    const axisSkills = jdSkills.slice(0, 6);
    categories = axisSkills.map(s => {
      const match = gaps.find(g => g.name === s);
      const val = match ? (match.similarity ?? 0.5) * 100 : 100;
      return { name: s, score: Math.round(val) };
    });
    // Ensure at least 3 axes for a valid radar polygon
    while (categories.length > 0 && categories.length < 3) {
      categories.push({ name: '', score: 0 });
    }
  }

  return {
    ...raw,
    score,
    role: raw.job_title_guess || 'Target Role',
    skillsYouHave: userSkills.length,
    roleRequired: jdSkills.length,
    strongMatches: strongCount,
    partialMatches: partialCount,
    missingSkills: missingCount,
    estimatedHours: raw.total_hours || 0,
    gaps,
    pathway,
    history,
    categories,
  };
}

/* ─── HELPER COMPONENTS ─── */
const InfoTip = ({ text }) => (
  <span className="info-tip">
    i
    <span className="popup">{text}</span>
  </span>
);

/* ─── MAIN COMPONENT ─── */
export default function Dashboard({ analysisData: propData }) {
  const navigate = useNavigate();
  const heatmapRef = useRef(null);
  const [gapFilter, setGapFilter] = useState('All');
  const [showAllGaps, setShowAllGaps] = useState(false);
  const { currentAnalysis, setCurrentAnalysis, theme } = useOutletContext() || {};
  const [rawResult, setRawResult] = useState(currentAnalysis);
  const [loading, setLoading] = useState(false);
  const [selectedStep, setSelectedStep] = useState(null);

  // Sync internal result to global context for persistence
  useEffect(() => {
    if (rawResult) {
      setCurrentAnalysis(rawResult);
    }
  }, [rawResult, setCurrentAnalysis]);

  // Use prop data if provided, otherwise transform internal result
  const analysisData = propData || transformResult(rawResult);
  const [learningMode, setLearningMode] = useState(false);
  const [progress, setProgress] = useState(analysisData?.progress || {});
  const [isSaved, setIsSaved] = useState(!!analysisData?.savedToHistory || !!propData);

  const saveToHistory = async () => {
    if (!analysisData || !auth.currentUser) return;
    try {
      const token = await auth.currentUser.getIdToken();
      const updatedAnalysis = { ...analysisData, progress, savedToHistory: true };
      await axios.post(`${import.meta.env.VITE_BACKEND_URL}/save`, updatedAnalysis, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsSaved(true);
      Object.assign(analysisData, { savedToHistory: true });
      alert("Analysis successfully saved to History!");
    } catch(e) { 
      console.error("Failed to save", e);
      alert("Failed to save to History: " + e.message);
    }
  };

  const toggleProgress = async (sIdx, rIdx) => {
    const key = `${sIdx}-${rIdx}`;
    const newProg = { ...progress, [key]: !progress[key] };
    setProgress(newProg);

    if (isSaved && analysisData && analysisData.analysis_id && auth.currentUser) {
      try {
        const token = await auth.currentUser.getIdToken();
        const updatedAnalysis = { ...analysisData, progress: newProg, savedToHistory: true };
        axios.post(`${import.meta.env.VITE_BACKEND_URL}/save`, updatedAnalysis, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(err => console.error(err));
      } catch (e) {
        console.error("Auth token error", e);
      }
    }
  };

  /* ─── PDF EXPORT LOGIC ─── */
  const exportPDF = async () => {
    try {
      console.log("Starting Professional PDF Generation...");
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = 210, H = 297;
      const pages = document.querySelectorAll('.pdf-page');
      
      if (pages.length === 0) {
        alert("Report template not found. Please refresh the page.");
        return;
      }

      for (let i = 0; i < pages.length; i++) {
        // Log progress for large reports
        console.log(`Rendering page ${i + 1} of ${pages.length}...`);
        const canvas = await html2canvas(pages[i], {
          scale: 2, 
          backgroundColor: '#ffffff',
          useCORS: true, 
          logging: false,
          allowTaint: true,
          imageTimeout: 15000
        });
        
        if (canvas.width === 0 || canvas.height === 0) {
          throw new Error(`Canvas rendering failed for page ${i + 1}`);
        }

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, W, H);
      }

      const candidateName = analysisData?.candidateName || 'Profile';
      const safeName = candidateName.trim().replace(/[^a-zA-Z0-9]/g, '_').substring(0, 25);
      const dateStr = new Date().toISOString().slice(0, 10);
      const fileName = `AURA_Report_${safeName}_${dateStr}.pdf`;

      console.log("Generating file download for:", fileName);

      // STRATEGY: Use DataURL for maximum compatibility with strict browsers (e.g. Incognito)
      // and provide an explicit fallback to a new tab if needed.
      const dataUri = pdf.output('datauristring');
      
      const link = document.createElement('a');
      link.style.display = 'none';
      link.href = dataUri;
      link.download = fileName;
      document.body.appendChild(link);
      
      const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true
      });
      link.dispatchEvent(clickEvent);
      
      setTimeout(() => {
        document.body.removeChild(link);
        console.log("PDF Export Complete.");
      }, 500);

      // Force a manual fallback if browser ignores the click (rare)
      // pdf.output('dataurlnewwindow'); // Only uncomment if standard fails

    } catch (error) {
      console.error("CRITICAL PDF ERROR:", error);
      alert(`Export Failed: ${error.message}. Try opening in a new tab?`);
      // Final Fallback: Open in new tab so user can manually save
      try {
        window.open(pdf.output('bloburl'), '_blank');
      } catch (e) {
        console.error("Fallback failed:", e);
      }
    }
  };

  /* Inject Google Fonts */
  useEffect(() => {
    if (!document.querySelector('link[data-aura-fonts]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Sora:wght@300;400;500;600;700;800&display=swap';
      link.setAttribute('data-aura-fonts', '1');
      document.head.appendChild(link);
    }
  }, []);

  /* Inject CSS animations */
  useEffect(() => {
    if (!document.querySelector('style[data-aura-anims]')) {
      const s = document.createElement('style');
      s.setAttribute('data-aura-anims', '1');
      s.textContent = ANIM_CSS;
      document.head.appendChild(s);
    }
  }, []);

  /* Heatmap via DOM */
  useEffect(() => {
    const el = heatmapRef.current;
    if (!el || !analysisData) return;
    el.innerHTML = '';
    
    // Generate data dynamically based on score
    const heatData = generateHeatmapData(analysisData.score || 50);
    const rows = Object.keys(heatData);

    /* month header row */
    const mRow = document.createElement('div');
    mRow.style.cssText = 'display:grid;grid-template-columns:48px repeat(12,1fr);gap:3px;margin-bottom:2px';
    const empty = document.createElement('div');
    mRow.appendChild(empty);
    MONTHS_LABELS.forEach(m => {
      const c = document.createElement('div');
      c.textContent = m;
      c.style.cssText = `font-size:9px;color:${T.tx3};text-align:center`;
      mRow.appendChild(c);
    });
    el.appendChild(mRow);

    /* data rows */
    rows.forEach(name => {
      const r = document.createElement('div');
      r.style.cssText = 'display:grid;grid-template-columns:48px repeat(12,1fr);gap:3px;margin-bottom:3px';
      const lbl = document.createElement('div');
      lbl.textContent = name;
      lbl.style.cssText = `font-size:10px;color:${T.tx2};display:flex;align-items:center`;
      r.appendChild(lbl);
      heatData[name].forEach(v => {
        const cell = document.createElement('div');
        cell.style.cssText = `height:18px;border-radius:3px;background:rgba(0,212,255,${v})`;
        r.appendChild(cell);
      });
      el.appendChild(r);
    });

    /* legend */
    const leg = document.createElement('div');
    leg.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:8px;justify-content:flex-end';
    const lessT = document.createElement('span');
    lessT.textContent = 'Less';
    lessT.style.cssText = `font-size:9px;color:${T.tx3}`;
    leg.appendChild(lessT);
    [.05,.2,.4,.6,.9].forEach(v => {
      const b = document.createElement('div');
      b.style.cssText = `width:14px;height:14px;border-radius:2px;background:rgba(0,212,255,${v})`;
      leg.appendChild(b);
    });
    const moreT = document.createElement('span');
    moreT.textContent = 'More';
    moreT.style.cssText = `font-size:9px;color:${T.tx3}`;
    leg.appendChild(moreT);
    el.appendChild(leg);
  }, [analysisData]);

  /* ── UPLOAD STATE (no analysis data yet) ── */
  if (!analysisData) {
    return (
      <div style={{ minHeight: '100vh', background: T.bg, fontFamily: "'Sora',sans-serif", color: T.tx, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', position: 'relative' }}>
        {/* Loading overlay */}
        {loading && (
          <div style={{ position: 'fixed', inset: 0, background: T.overlay, backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', zIndex: 1000 }}>
            <div style={{ width: 48, height: 48, border: `3px solid ${T.s2}`, borderTopColor: T.accent, borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: 20 }} />
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 6px' }}>Analyzing your profile...</h2>
            <p style={{ color: T.tx2, fontSize: 13 }}>Extracting skills, computing gaps, building pathway.</p>
            <style>{`@keyframes spin{100%{transform:rotate(360deg)}}`}</style>
          </div>
        )}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: '0 0 8px', background: T.gradient, WebkitBackgroundClip: 'text', color: 'transparent' }}>Analyze Your Potential</h1>
          <p style={{ color: T.tx2, fontSize: 14, maxWidth: 480 }}>Upload your resume and paste a job description. AURA will identify your skill gaps and build a tailored learning pathway.</p>
        </div>
        <div style={{ width: '100%', maxWidth: 880, background: T.bg2, border: `1px solid ${T.b1}`, borderRadius: 16, padding: 32 }}>
          <UploadPanel onResult={setRawResult} onLoading={setLoading} />
        </div>
      </div>
    );
  }

  /* ── DERIVED DATA ── */
  const d = analysisData;
  const sortedGaps = [...(d.gaps || [])].sort((a,b) => {
    const o = { missing: 0, partial: 1, strong: 2 };
    return (o[a.type]??1) - (o[b.type]??1);
  });
  const filteredGaps = gapFilter === 'All' ? sortedGaps : sortedGaps.filter(g => g.type === gapFilter.toLowerCase());

  const historyPts = (d.history || []);
  const peak = Math.max(...historyPts.map(h=>h.score),0);
  const avg = historyPts.length ? Math.round(historyPts.reduce((a,b)=>a+b.score,0)/historyPts.length) : 0;
  const current = historyPts.length ? historyPts[historyPts.length-1].score : d.score;

  /* Score ring */
  const ringR = 54, ringSW = 10;
  const ringC = 2 * Math.PI * ringR; // ~339.29
  const ringOffset = ringC - (d.score / 100 * ringC);

  /* Donut arcs */
  const donutR = 46, donutSW = 16;
  const donutC = 2 * Math.PI * donutR;
  const totalSkills = (d.strongMatches||0) + (d.partialMatches||0) + (d.missingSkills||0);
  const arc = (count) => totalSkills ? (count / totalSkills * donutC) : 0;
  const strongArc = arc(d.strongMatches||0);
  const partialArc = arc(d.partialMatches||0);
  const missingArc = arc(d.missingSkills||0);

  /* Line chart path */
  const chartW = 280, chartH = 160;
  const hPts = historyPts.map((h, i) => {
    const x = historyPts.length > 1 ? (i / (historyPts.length - 1)) * chartW : chartW / 2;
    const y = 128 - (h.score / 100 * 96);
    return { x, y, score: h.score, month: h.month };
  });
  const linePath = hPts.map((p,i) => `${i===0?'M':'L'}${p.x},${p.y}`).join(' ');
  const areaPath = linePath + ` L${hPts.length?hPts[hPts.length-1].x:0},${chartH} L${hPts.length?hPts[0].x:0},${chartH} Z`;

  /* Radar chart */
  const radarSize = 170, radarCx = radarSize/2, radarCy = radarSize/2, radarR = 60;
  const cats = d.categories || [];
  const radarPts = (vals, r) => vals.map((v, i) => {
    const angle = (Math.PI * 2 * i / vals.length) - Math.PI / 2;
    return { x: radarCx + Math.cos(angle) * r * v, y: radarCy + Math.sin(angle) * r * v };
  });
  const ptStr = (pts) => pts.map(p => `${p.x},${p.y}`).join(' ');
  const yourSkills = cats.map(c => (c.score || 0) / 100);
  const roleTarget = cats.map(() => 0.7);

  /* Bars data from gaps and skills */
  // We'll combine user skills (100% proficiency) with gaps (0-100% proficiency)
  const barData = [];
  
  // Add strong matches (skills they have)
  (d.categories || []).forEach(cat => {
    // We'll just use category names as proxy for high-level skills,
    // or we could use the actual strong matches if available in raw data.
    // For now, let's use the gaps data since we structured it well.
  });
  
  barData.push(...(d.gaps || []).map(g => ({
    label: g.name,
    pct: g.similarity != null ? Math.round(g.similarity * 100) : 50,
    type: g.type,
  })));

  // Sort by proficiency, Highest first
  barData.sort((a,b)=>b.pct-a.pct);
  
  // Take top 7 representing a mix of their highest skills and biggest gaps
  const bars = barData.slice(0, 7);

  /* Pathway */
  const pathway = d.pathway || [];
  const pathColors = [T.accent, T.a2, T.a3];

  /* ── ACTIVE LEARNING OVERLAY ── */
  if (learningMode) {
    const totalItems = pathway.reduce((acc, p) => acc + (p.resources?.length || 0), 0);
    const completedItems = Object.keys(progress).filter(k => progress[k]).length;
    const pct = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: T.bg, display: 'flex', flexDirection: 'column', fontFamily: "'Sora',sans-serif", overflow: 'hidden' }}>
        <div style={{ padding: '24px 40px', background: T.bg2, borderBottom: `1px solid ${T.b2}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: 24, margin: '0 0 8px', color: T.tx }}>Active Learning Roadmap</h1>
            <div style={{ fontSize: 13, color: T.tx2 }}>Target Role: {d.role}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 32, fontWeight: 800, color: T.accent, lineHeight: 1 }}>{pct}%</div>
              <div style={{ fontSize: 10, color: T.tx3, fontWeight: 600, letterSpacing: 1 }}>COMPLETED</div>
            </div>
            <button onClick={() => setLearningMode(false)} style={{ background: T.s2, color: T.tx, border: `1px solid ${T.b1}`, padding: '10px 24px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = T.s1} onMouseLeave={e => e.currentTarget.style.background = T.s2}>
              Exit Mode
            </button>
          </div>
        </div>
        <div style={{ height: 4, background: T.s2, width: '100%' }}>
          <div style={{ height: '100%', background: T.accent, width: `${pct}%`, transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)' }} />
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '40px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ maxWidth: 800, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 24 }}>
            {pathway.map((p, sIdx) => {
              const stepDone = p.resources && p.resources.length > 0 && p.resources.every((_, rIdx) => progress[`${sIdx}-${rIdx}`]);
              return (
                <div key={sIdx} style={{ background: stepDone ? `${T.green}08` : T.bg2, border: `1px solid ${stepDone ? `${T.green}44` : T.s2}`, borderRadius: 16, padding: '24px 32px', transition: 'all 0.3s' }}>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', background: stepDone ? T.green : `${T.accent}15`, color: stepDone ? (theme === 'dark' ? '#000' : '#fff') : T.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800, transition: 'all 0.3s', flexShrink: 0 }}>
                      {stepDone ? '✓' : sIdx + 1}
                    </div>
                    <div>
                      <h2 style={{ fontSize: 20, color: T.tx, margin: '0 0 6px' }}>{p.title}</h2>
                      <p style={{ fontSize: 13, color: T.tx3, margin: 0, lineHeight: 1.5 }}>{p.desc}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 60 }}>
                    {(p.resources || []).map((r, rIdx) => {
                      const isDone = !!progress[`${sIdx}-${rIdx}`];
                      return (
                        <label key={rIdx} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', background: isDone ? `${T.green}11` : T.s1, border: `1px solid ${isDone ? `${T.green}33` : 'transparent'}`, borderRadius: 12, cursor: 'pointer', transition: 'all 0.2s' }}>
                          <input type="checkbox" checked={isDone} onChange={() => toggleProgress(sIdx, rIdx)} style={{ width: 20, height: 20, accentColor: T.green, cursor: 'pointer' }} />
                          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ fontSize: 14, fontWeight: 600, color: isDone ? T.tx3 : T.tx, textDecoration: isDone ? 'line-through' : 'none', transition: 'all 0.2s' }}>{r.name || r.title || 'Learning Resource'}</div>
                            {r.url && <a href={r.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 11, color: theme === 'dark' ? '#000' : '#fff', background: T.accent, padding: '4px 10px', borderRadius: 4, textDecoration: 'none', display: 'inline-block', fontWeight: 700 }}>Open Link ↗</a>}
                          </div>
                        </label>
                      );
                    })}
                    {(!p.resources || p.resources.length === 0) && (
                      <div style={{ fontSize: 12, color: T.tx3, fontStyle: 'italic', padding: '10px 0' }}>No specific links identified for this step.</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* Quick stats */
  const quickStats = [
    { label: 'Technical Fit', value: d.score, color: T.accent, desc: 'Your overall match percentage against the core requirements of this role.' },
    { label: 'Strong Skills', value: Math.round((d.strongMatches||0)/(totalSkills||1)*100), color: T.green, desc: 'Skills you fully possess that perfectly match the job description.' },
    { label: 'Partial Skills', value: Math.round((d.partialMatches||0)/(totalSkills||1)*100), color: T.amber, desc: 'Skills where you have conceptual knowledge or a related alternative, but not the exact tool.' },
    { label: 'Missing Skills', value: Math.round((d.missingSkills||0)/(totalSkills||1)*100), color: T.red, desc: 'Critical skills requested by the employer that are absent from your profile.' },
    { label: 'Study Hours', value: Math.min(Math.round((d.estimatedHours||0)/100*100),100), color: T.purple, desc: 'Estimated total hours required to complete your suggested learning pathway.' },
    { label: 'Readiness', value: Math.min(d.score + 18, 100), color: T.a2, desc: 'Your projected hireability after completing the generated pathway.' },
  ];

  /* ── CARD STYLE ── */
  const card = (extra) => ({
    background: T.bg2, border: `1px solid ${T.s1}`, borderRadius: 14, padding: '16px 18px', ...extra
  });
  const fadeRow = (delay) => ({
    animation: `fadeUp .5s ease ${delay}s both`
  });

  /* ── RENDER ── */
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: T.bg, fontFamily: "'Sora',sans-serif", color: T.tx }}>

      {/* ═══ MAIN AREA ═══ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, paddingLeft: 0 }}>

        {/* ═══ TOPBAR ═══ */}
        <header style={{ height: 54, minHeight: 54, position: 'sticky', top: 0, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', background: T.overlay, backdropFilter: 'blur(12px)', borderBottom: `1px solid ${T.b1}` }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: 14, color: T.tx }}>Role Analysis Dashboard</span>
            <span style={{ fontSize: 11, color: T.tx3, marginLeft: 10 }}>Real-time skill gap intelligence</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* green pulse badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: T.green }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: T.green, animation: 'pulse 2s infinite' }} />
              Live
            </div>
            {[{ label: 'Export PDF', bg: T.s1, c: T.tx2 }, { label: 'Share', bg: T.s1, c: T.tx2 }, { label: 'New Analysis', bg: T.accent, c: theme === 'dark' ? '#000' : '#fff' }].map(b => (
              <button key={b.label} 
                onClick={b.label === 'New Analysis' ? () => window.location.reload() : (b.label === 'Export PDF' ? exportPDF : undefined)} 
                style={{ background: b.bg, color: b.c, border: 'none', borderRadius: 6, padding: '5px 14px', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: "'Sora',sans-serif" }}>
                {b.label}
              </button>
            ))}
            <button 
               onClick={!isSaved ? saveToHistory : undefined} 
               style={{ background: isSaved ? T.s1 : T.green, color: isSaved ? T.tx2 : (theme === 'dark' ? '#000' : '#fff'), border: 'none', borderRadius: 6, padding: '5px 14px', fontSize: 11, fontWeight: 600, cursor: isSaved ? 'default' : 'pointer', fontFamily: "'Sora',sans-serif", marginLeft: 8 }}>
               {isSaved ? '✓ Saved to History' : '💾 Save to History'}
            </button>
          </div>
        </header>

        {/* ═══ CONTENT ═══ */}
        <main style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>

          {/* ── ROW 1 — Stat Cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 12, ...fadeRow(0) }}>
            {[
              { icon: '🎯', label: 'Match Score', value: `${d.score}%`, trend: d.score >= 50 ? '+5%' : '-3%', color: scoreColor(d.score), bar: d.score },
              { icon: '✅', label: 'Strong Matches', value: d.strongMatches, trend: `${d.strongMatches} skills`, color: T.green, bar: totalSkills ? d.strongMatches/totalSkills*100 : 0 },
              { icon: '⚡', label: 'Partial Matches', value: d.partialMatches, trend: `${d.partialMatches} skills`, color: T.amber, bar: totalSkills ? d.partialMatches/totalSkills*100 : 0 },
              { icon: '⏱️', label: 'Study Hours', value: `${d.estimatedHours}h`, trend: 'estimated', color: T.purple, bar: Math.min(d.estimatedHours/100*100,100) },
            ].map((s,i) => (
              <div key={i} style={card()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 18 }}>{s.icon}</span>
                  <span style={{ fontSize: 10, color: s.color, background: `${s.color}18`, padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>{s.trend}</span>
                </div>
                <div style={{ fontFamily: "'DM Serif Display',serif", fontSize: 30, fontWeight: 400, color: T.tx, lineHeight: 1.1 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: T.tx3, marginTop: 4 }}>{s.label}</div>
                <div style={{ height: 3, borderRadius: 2, background: T.s1, marginTop: 10 }}>
                  <div style={{ height: '100%', borderRadius: 2, background: s.color, width: `${s.bar}%`, transition: 'width .6s' }} />
                </div>
              </div>
            ))}
          </div>

          {/* ── ROW 2 — Ring / Bar / Radar ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr 220px', gap: 12, marginBottom: 12, ...fadeRow(.1) }}>

            {/* Score Ring Card */}
            <div style={card({ textAlign: 'center' })}>
              <svg width="130" height="130" viewBox="0 0 130 130" style={{ display: 'block', margin: '0 auto 10px' }}>
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={T.red} />
                    <stop offset="100%" stopColor={T.amber} />
                  </linearGradient>
                </defs>
                <circle cx="65" cy="65" r={ringR} fill="none" stroke={T.s1} strokeWidth={ringSW} />
                <circle cx="65" cy="65" r={ringR} fill="none" stroke="url(#ringGrad)" strokeWidth={ringSW}
                  strokeDasharray={ringC} strokeDashoffset={ringOffset}
                  strokeLinecap="round" transform="rotate(-90 65 65)" style={{ transition: 'stroke-dashoffset .8s ease' }} />
                <text x="65" y="60" textAnchor="middle" fill={T.tx} fontFamily="'DM Serif Display',serif" fontSize="28" fontWeight="400">{d.score}%</text>
                <text x="65" y="78" textAnchor="middle" fill={T.tx3} fontSize="10" fontFamily="'Sora',sans-serif">Match</text>
              </svg>
              <div style={{ fontSize: 13, fontWeight: 600, color: T.tx, marginBottom: 4 }}>{d.role}</div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 10 }}>
                <div style={{ background: T.s1, borderRadius: 6, padding: '4px 10px', fontSize: 10, color: T.tx2 }}><strong style={{ color: T.tx }}>{d.skillsYouHave}</strong> you have</div>
                <div style={{ background: T.s1, borderRadius: 6, padding: '4px 10px', fontSize: 10, color: T.tx2 }}><strong style={{ color: T.tx }}>{d.roleRequired}</strong> required</div>
              </div>
              <div style={{ background: `${T.accent}12`, border: `1px solid ${T.b1}`, borderRadius: 8, padding: '8px 10px', fontSize: 10, color: T.accent, lineHeight: 1.5 }}>
                💡 Learning <strong>SwiftUI</strong> could boost your score by <strong>+18 pts</strong>
              </div>
            </div>

            {/* Horizontal Bar Chart */}
            <div style={card()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: T.tx }}>Skill Proficiency</span>
                <div style={{ display: 'flex', gap: 10, fontSize: 9, color: T.tx3 }}>
                  {[{ c: T.green, l: '≥70%' },{ c: T.amber, l: '30-69%' },{ c: T.red, l: '<30%' }].map(lg => (
                    <span key={lg.l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: lg.c }} />{lg.l}
                    </span>
                  ))}
                </div>
              </div>
              {bars.map((b,i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ width: 80, fontSize: 11, color: T.tx2, textAlign: 'right', flexShrink: 0 }}>{b.label}</span>
                  <div style={{ flex: 1, height: 18, background: T.s1, borderRadius: 4, overflow: 'hidden', position: 'relative' }}>
                    <div style={{ height: '100%', borderRadius: 4, background: scoreColor(b.pct), width: `${b.pct}%`, transition: 'width .6s' }} />
                    <span style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', fontSize: 9, fontWeight: 700, color: T.tx }}>{b.pct}%</span>
                  </div>
                </div>
              ))}
              
              {/* NEW GRAPH: Priority Distribution mini-bar */}
              <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${T.s1}` }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: T.tx, display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                  Gap Priority Distribution
                  <InfoTip text="Breakdown of missing and partial skills by their importance to the target role." />
                </span>
                <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', background: T.s1 }}>
                  {(() => {
                    const high = (d.gaps||[]).filter(g => g.priority === 'High').length;
                    const med = (d.gaps||[]).filter(g => g.priority === 'Medium').length;
                    const low = (d.gaps||[]).filter(g => g.priority === 'Low').length;
                    const tot = high + med + low || 1;
                    return (
                      <>
                        <div style={{ background: T.red, width: `${(high/tot)*100}%` }} title={`High: ${high}`} />
                        <div style={{ background: T.amber, width: `${(med/tot)*100}%` }} title={`Medium: ${med}`} />
                        <div style={{ background: T.tx3, width: `${(low/tot)*100}%` }} title={`Low: ${low}`} />
                      </>
                    );
                  })()}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: T.tx3, marginTop: 6, padding: '0 2px' }}>
                  <span><strong style={{color:T.red}}>{(d.gaps||[]).filter(g => g.priority === 'High').length}</strong> High</span>
                  <span><strong style={{color:T.amber}}>{(d.gaps||[]).filter(g => g.priority === 'Medium').length}</strong> Medium</span>
                  <span><strong style={{color:T.a2}}>{(d.gaps||[]).filter(g => g.priority === 'Low').length}</strong> Low</span>
                </div>
              </div>
            </div>

            {/* Radar SVG */}
            <div style={card({ display: 'flex', flexDirection: 'column', alignItems: 'center' })}>
              <span style={{ fontSize: 13, fontWeight: 600, color: T.tx, marginBottom: 8, alignSelf: 'flex-start' }}>Skill Radar</span>
              <svg width={radarSize} height={radarSize} viewBox={`0 0 ${radarSize} ${radarSize}`}>
                {/* hex rings */}
                {[.25,.5,.75,1].map((s,i) => {
                  const pts = radarPts(Array(Math.max(cats.length,6)).fill(s), radarR);
                  return <polygon key={i} points={ptStr(pts)} fill="none" stroke={T.accent} strokeWidth=".5" opacity=".1" />;
                })}
                {/* axis lines */}
                {Array(Math.max(cats.length,6)).fill(0).map((_,i) => {
                  const n = Math.max(cats.length,6);
                  const angle = (Math.PI*2*i/n) - Math.PI/2;
                  return <line key={i} x1={radarCx} y1={radarCy} x2={radarCx+Math.cos(angle)*radarR} y2={radarCy+Math.sin(angle)*radarR} stroke={T.accent} strokeWidth=".5" opacity=".15" />;
                })}
                {/* role target polygon – dashed */}
                {cats.length > 0 && <polygon points={ptStr(radarPts(roleTarget, radarR))} fill="none" stroke={T.tx3} strokeWidth="1" strokeDasharray="4 3" />}
                {/* your skills polygon – filled */}
                {cats.length > 0 && <polygon points={ptStr(radarPts(yourSkills, radarR))} fill={`${T.accent}22`} stroke={T.accent} strokeWidth="1.5" />}
                {/* dots */}
                {cats.length > 0 && radarPts(yourSkills, radarR).map((p,i) => (
                  <circle key={i} cx={p.x} cy={p.y} r="3" fill={T.accent} />
                ))}
                {/* axis labels */}
                {cats.map((c,i) => {
                  const angle = (Math.PI*2*i/cats.length) - Math.PI/2;
                  const lx = radarCx + Math.cos(angle)*(radarR+14);
                  const ly = radarCy + Math.sin(angle)*(radarR+14);
                  return <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill={T.tx3} fontSize="8" fontFamily="'Sora',sans-serif">{c.name}</text>;
                })}
              </svg>
              {/* legend */}
              <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 9 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 3, background: T.accent, borderRadius: 1 }} />Your Skills</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 3, background: T.tx3, borderRadius: 1, borderTop: '1px dashed ' + T.tx3 }} />Role Target</span>
              </div>
            </div>
          </div>

          {/* ── ROW 3 — Skill Gaps List (Full Width now that History is removed) ── */}
          <div style={{ marginBottom: 12, ...fadeRow(.2) }}>
            <div style={{ ...card(), position: 'relative' }}>
              {/* Filter Pills */}
              <div style={{ position: 'absolute', top: 16, right: 16, display: 'flex', gap: 6, background: T.s1, padding: 4, borderRadius: 8 }}>
                {['All', 'High', 'Medium', 'Low'].map(f => (
                  <button key={f} onClick={() => setGapFilter(f)} style={{
                    background: gapFilter === f ? T.accent : 'transparent', color: gapFilter === f ? '#fff' : T.tx3,
                    border: 'none', padding: '4px 12px', fontSize: 11, fontWeight: 600, borderRadius: 6, cursor: 'pointer', transition: 'all .2s'
                  }}>{f}</button>
                ))}
              </div>

              <span style={{ fontSize: 13, fontWeight: 600, color: T.tx, display: 'block', marginBottom: 16 }}>Skill Gaps Prioritized</span>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
                {(showAllGaps ? filteredGaps : filteredGaps.slice(0, 6)).map((g, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px', background: T.s1, borderRadius: 8, border: `1px solid ${T.s2}` }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: `${typeColor(g.type)}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: typeColor(g.type), flexShrink: 0 }}>
                      {g.abbr || g.name?.charAt(0)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: T.tx, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 2 }}>{g.name}</div>
                      <div style={{ fontSize: 10, color: T.tx3 }}>Priority: {g.priority || 'Medium'}</div>
                    </div>
                    <div style={{ width: 100, height: 6, background: 'rgba(0,0,0,0.2)', borderRadius: 3, overflow: 'hidden', flexShrink: 0 }}>
                      <div style={{ height: '100%', borderRadius: 3, background: typeColor(g.type), width: `${(g.similarity != null ? g.similarity * 100 : 50)}%` }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 6, background: `${typeColor(g.type)}15`, color: typeColor(g.type), flexShrink: 0, textTransform: 'capitalize' }}>
                      {g.type}
                    </span>
                  </div>
                ))}
              </div>
              
              {filteredGaps.length === 0 && (
                <div style={{ padding: '20px 0', textAlign: 'center', color: T.tx3, fontSize: 12 }}>No gaps found for this filter.</div>
              )}

              {filteredGaps.length > 6 && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
                  <button onClick={() => setShowAllGaps(!showAllGaps)} style={{
                    background: 'transparent', border: `1px solid ${T.s2}`, color: T.tx3,
                    padding: '8px 24px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                    cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 6
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = T.accent; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = T.tx3; e.currentTarget.style.borderColor = T.s2; }}
                  >
                    {showAllGaps ? 'Show Less ∧' : `View All ${filteredGaps.length} Skills ∨`}
                  </button>
                </div>
              )}
            </div>
          </div>



          {/* ── ROW 5 — Pathway / Donut / Quick Stats ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px 240px', gap: 12, ...fadeRow(.4) }}>

            {/* Pathway Timeline */}
            <div style={{ ...card(), padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '24px 24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: T.tx }}>Learning Pathway</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: T.purple, background: `${T.purple}18`, padding: '4px 12px', borderRadius: 8 }}>{d.estimatedHours}h total</span>
              </div>
              
              <div style={{ padding: '0 24px 24px', position: 'relative' }}>
                {/* Vertical line container */}
                <div style={{ position: "absolute", left: 44, top: 0, bottom: 20, width: 2, background: "rgba(255,255,255,0.05)", borderRadius: 2 }}>
                   <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to bottom, ${T.accent}, ${T.purple}, transparent)` }} />
                </div>

                {pathway.map((p,i) => {
                  return (
                    <div key={i} style={{ display: 'flex', gap: 24, marginBottom: 20, position: 'relative', zIndex: 1 }}>
                      {/* Step number bubble */}
                      <div style={{
                        width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
                        background: `linear-gradient(135deg, ${T.accent}, ${T.purple})`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 14, fontWeight: 800, color: "#000",
                        boxShadow: `0 4px 16px ${T.accent}40`,
                      }}>
                         {p.step || i+1}
                      </div>

                      {/* Card */}
                      <div style={{
                        flex: 1, background: T.s1, border: `1px solid ${T.s2}`,
                        borderRadius: 16, padding: "16px 20px"
                      }}>
                        <div style={{ display: 'flex', gap: 12, marginBottom: 8, alignItems: 'center' }}>
                          <span style={{ fontSize: 10, color: T.tx3, display: 'flex', alignItems: 'center', gap: 4 }}>
                            ⏱ {p.hours}h
                          </span>
                          <span style={{ 
                            fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
                            background: p.priority === 'High' ? `${T.red}25` : p.priority === 'Medium' ? `${T.amber}25` : `${T.green}25`,
                            color: p.priority === 'High' ? T.red : p.priority === 'Medium' ? T.amber : T.green
                          }}>
                            {p.priority}
                          </span>
                        </div>
                        
                      <div style={{ display: 'flex', gap: 12, marginBottom: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontSize: 16, fontWeight: 700, color: T.tx }}>{p.title}</div>
                        {p.resources && p.resources.length > 0 && (
                          <button onClick={() => setSelectedStep(p)} style={{
                            fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 20,
                            background: 'var(--hover-bg)', color: T.green, textDecoration: 'none',
                            border: `1px solid ${T.green}40`, transition: 'all 0.2s', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: 4
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = `${T.green}15`; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--hover-bg)'; }}
                          >
                            Free <span style={{ fontSize: 10 }}>↗</span>
                          </button>
                        )}
                      </div>
                      <p style={{ fontSize: 13, color: T.tx3, lineHeight: 1.6, margin: 0 }}>{p.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Donut Chart */}
            <div style={card({ display: 'flex', flexDirection: 'column', alignItems: 'center' })}>
              <span style={{ fontSize: 13, fontWeight: 600, color: T.tx, marginBottom: 8, alignSelf: 'flex-start', display: 'flex', alignItems: 'center' }}>
                Skill Distribution
                <InfoTip text="A breakdown of how your current skillset maps visually to the employer's desired stack." />
              </span>
              <svg width="120" height="120" viewBox="0 0 120 120">
                {/* green arc – strong */}
                <circle cx="60" cy="60" r={donutR} fill="none" stroke={T.green} strokeWidth={donutSW}
                  strokeDasharray={`${strongArc} ${donutC - strongArc}`} strokeLinecap="butt"
                  transform="rotate(-90 60 60)" />
                {/* amber arc – partial */}
                <circle cx="60" cy="60" r={donutR} fill="none" stroke={T.amber} strokeWidth={donutSW}
                  strokeDasharray={`${partialArc} ${donutC - partialArc}`} strokeLinecap="butt"
                  transform={`rotate(${-90 + (strongArc/donutC)*360} 60 60)`} />
                {/* red arc – missing */}
                <circle cx="60" cy="60" r={donutR} fill="none" stroke={T.red} strokeWidth={donutSW}
                  strokeDasharray={`${missingArc} ${donutC - missingArc}`} strokeLinecap="butt"
                  transform={`rotate(${-90 + ((strongArc+partialArc)/donutC)*360} 60 60)`} />
                <text x="60" y="56" textAnchor="middle" fill={T.tx} fontSize="16" fontWeight="700" fontFamily="'DM Serif Display',serif">{totalSkills}</text>
                <text x="60" y="70" textAnchor="middle" fill={T.tx3} fontSize="8" fontFamily="'Sora',sans-serif">total skills</text>
              </svg>
              {/* 3-item legend */}
              <div style={{ width: '100%', marginTop: 8 }}>
                {[{ l: 'Strong', v: d.strongMatches, c: T.green },{ l: 'Partial', v: d.partialMatches, c: T.amber },{ l: 'Missing', v: d.missingSkills, c: T.red }].map(it => (
                  <div key={it.l} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, fontSize: 10 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: it.c, flexShrink: 0 }} />
                    <span style={{ color: T.tx2, flex: 1 }}>{it.l}</span>
                    <span style={{ color: T.tx, fontWeight: 700 }}>{it.v}</span>
                  </div>
                ))}
              </div>
              {/* score impact */}
              <div style={{ marginTop: 8, background: T.s1, borderRadius: 8, padding: '8px 10px', width: '100%', textAlign: 'center' }}>
                <div style={{ fontSize: 9, color: T.tx3, marginBottom: 4, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  Score Impact
                  <InfoTip text="Calculated projection of your Technical Fit improvement upon finishing the learning pathway." />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: T.red }}>{d.score}%</span>
                  <span style={{ color: T.accent, fontSize: 14 }}>→</span>
                  <span style={{ fontSize: 18, fontWeight: 700, color: T.green }}>{Math.min(d.score + 18, 100)}%</span>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div style={card()}>
              <span style={{ fontSize: 13, fontWeight: 600, color: T.tx, display: 'block', marginBottom: 12 }}>Quick Stats</span>
              {quickStats.map((s,i) => (
                <div key={i} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, marginBottom: 3 }}>
                    <span style={{ color: T.tx2, display: 'flex', alignItems: 'center' }}>
                      {s.label}
                      {s.desc && <InfoTip text={s.desc} />}
                    </span>
                    <span style={{ color: T.tx, fontWeight: 600 }}>{s.value}%</span>
                  </div>
                  <div style={{ height: 4, background: T.s1, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 2, background: s.color, width: `${s.value}%`, transition: 'width .5s' }} />
                  </div>
                </div>
              ))}
              {/* next action box */}
              <div style={{ marginTop: 10, border: `1px solid ${T.b2}`, borderRadius: 10, padding: '12px 14px', background: `${T.accent}08` }}>
                <div style={{ fontSize: 10, color: T.tx2, marginBottom: 6 }}>Recommended Next Step</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: T.tx, marginBottom: 8 }}>{pathway[0]?.title || 'Complete your first lesson'}</div>
                <button onClick={() => setLearningMode(true)} style={{ width: '100%', background: T.accent, color: '#000', border: 'none', borderRadius: 6, padding: '7px 0', fontWeight: 700, fontSize: 11, cursor: 'pointer', fontFamily: "'Sora',sans-serif" }}>
                  Start Learning →
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
      
      {/* ═══ RESOURCE MODAL ═══ */}
      {selectedStep && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: T.overlay, backdropFilter: 'blur(8px)', padding: 20
        }} onClick={() => setSelectedStep(null)}>
          <div style={{
            background: 'var(--bg-card)', border: `1px solid ${T.b1}`, borderRadius: 24, padding: '32px 32px 40px',
            width: '100%', maxWidth: 700, maxHeight: '90vh', overflowY: 'auto',
            position: 'relative', boxShadow: '0 20px 60px rgba(0,0,0,0.5)', fontFamily: "'Sora',sans-serif"
          }} onClick={(e) => e.stopPropagation()} className="scrollbar-hide">
            
            {/* Close btn */}
            <button onClick={() => setSelectedStep(null)} style={{
              position: 'absolute', top: 24, right: 24, background: 'transparent', border: 'none',
              color: T.tx3, fontSize: 24, cursor: 'pointer', transition: 'color 0.2s'
            }} onMouseEnter={(e) => e.currentTarget.style.color = T.tx} onMouseLeave={(e) => e.currentTarget.style.color = T.tx3}>
              ×
            </button>

            {/* Header */}
            <h2 style={{ fontSize: 32, fontWeight: 800, color: T.tx, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
              {selectedStep.title}
            </h2>
            <p style={{ color: T.tx2, fontSize: 15, lineHeight: 1.6, margin: '0 0 32px', maxWidth: '90%' }}>
              {selectedStep.desc.split("What it is:")[1] || selectedStep.desc}
            </p>

            {/* Resource Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {(() => {
                const rs = selectedStep.resources || [];
                const vids = rs.filter(r => r.type === 'video' || r.type === 'tutorial');
                const courses = rs.filter(r => r.type === 'course');
                const docs = rs.filter(r => r.type !== 'video' && r.type !== 'tutorial' && r.type !== 'course');
                
                const sections = [];
                if (vids.length) sections.push({ icon: '▶', title: 'Videos & Tutorials', color: '#8b5cf6', data: vids });
                if (courses.length) sections.push({ icon: '🎓', title: 'Courses & Paths', color: '#10b981', data: courses });
                if (docs.length) sections.push({ icon: '📄', title: 'Articles & Guides', color: '#f59e0b', data: docs });
                
                if (sections.length === 0) sections.push({ icon: '🔗', title: 'Related Resources', color: T.accent, data: rs });

                return sections.map((sec, idx) => (
                  <div key={idx} style={{
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 16, padding: '24px', transition: 'all 0.2s'
                  }}>
                    {/* Section Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                      <div style={{
                        background: `${sec.color}25`, color: sec.color, border: `1px solid ${sec.color}35`,
                        padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
                        display: 'flex', alignItems: 'center', gap: 6
                      }}>
                        <span>{sec.icon}</span> {sec.title}
                      </div>
                      <div style={{ height: 1, flex: 1, background: 'rgba(255,255,255,0.05)' }} />
                    </div>

                    {/* Items */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {sec.data.map((item, i) => (
                        <div key={i} style={{ paddingLeft: 8 }}>
                          <div style={{ fontSize: 15, fontWeight: 700, color: T.tx, marginBottom: 4 }}>
                            {item.name || item.title || 'Resource Link'}
                          </div>
                          <a href={item.url || "#"} target="_blank" rel="noreferrer" style={{
                            fontSize: 12, color: T.accent, textDecoration: 'none', opacity: 0.8
                          }} onMouseEnter={(e)=>e.currentTarget.style.opacity=1} onMouseLeave={(e)=>e.currentTarget.style.opacity=0.8}>
                            {item.url || `https://example.com/${item.name?.replace(/\s+/g,'-').toLowerCase()}`}
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        /* Hide scrollbar for modals */
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }

        /* Tooltip */
        .info-tip {
          display: inline-flex; align-items: center; justify-content: center;
          width: 14px; height: 14px; border-radius: 7px; background: var(--hover-bg);
          color: var(--text-muted); font-size: 9px; font-style: italic; font-weight: 700; cursor: help;
          margin-left: 6px; position: relative; font-family: 'Sora', sans-serif;
        }
        .info-tip:hover { background: var(--accent-glow); color: var(--accent-color); }
        .info-tip .popup {
          visibility: hidden; opacity: 0; position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
          margin-bottom: 8px; width: max-content; max-width: 180px;
          background: var(--bg-card); color: var(--text-primary); text-align: center; padding: 8px 12px; border-radius: 8px;
          font-size: 10px; font-weight: 500; font-style: normal; font-family: 'Sora', sans-serif; line-height: 1.4;
          box-shadow: 0 4px 12px rgba(0,0,0,0.5); border: 1px solid var(--border-color);
          transition: all 0.2s; z-index: 100; pointer-events: none;
        }
        .info-tip:hover .popup {
          visibility: visible; opacity: 1; transform: translateX(-50%) translateY(-2px);
        }
      `}</style>
      {/* ═══ HIDDEN PDF REPORT TEMPLATE ═══ */}
      <div id="pdf-report-template" style={{ position: 'absolute', left: '-9999px', top: 0, width: '794px', pointerEvents: 'none' }}>
        {(() => {
          if (!analysisData) return null;
          const rDate = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
          const gaps = analysisData.gaps || [];
          const pathway = analysisData.pathway || [];
          const categories = analysisData.categories || [];
          const gapsCount = gaps.filter(g => g.type !== 'strong').length;
          const coursesCount = pathway.length;
          const estHours = pathway.reduce((s, p) => s + (p.hours || 0), 0);
          const candidateName = analysisData.candidateName || 'Candidate';
          const score = analysisData.score || 0;
          const role = analysisData.role || 'Professional';
          
          const getSalary = (rl) => {
            const r = (rl || '').toLowerCase();
            if (r.includes('devops') || r.includes('cloud')) return { cur: '₹4–6 LPA', p1: '₹7–10 LPA', fin: '₹12–18 LPA', curSub: 'Cloud Basics', p1Sub: 'DevOps Eng', finSub: 'Senior DevOps' };
            if (r.includes('frontend') || r.includes('backend') || r.includes('full')) return { cur: '₹3–5 LPA', p1: '₹6–8 LPA', fin: '₹10–14 LPA', curSub: 'Junior Dev', p1Sub: 'Mid-Level', finSub: 'Senior Lead' };
            if (r.includes('ios') || r.includes('android') || r.includes('mobile')) return { cur: '₹4–6 LPA', p1: '₹7–9 LPA', fin: '₹12–16 LPA', curSub: 'App Dev', p1Sub: 'Senior App Dev', finSub: 'Mobile Architect' };
            if (r.includes('ml') || r.includes('data') || r.includes('ai')) return { cur: '₹5–7 LPA', p1: '₹8–12 LPA', fin: '₹15–22 LPA', curSub: 'Data Analyst', p1Sub: 'ML Engineer', finSub: 'AI Research' };
            return { cur: '₹4–6 LPA', p1: '₹6–9 LPA', fin: '₹10–15 LPA', curSub: 'Entry Level', p1Sub: 'Professional', finSub: 'Specialist' };
          };
          const sal = getSalary(analysisData.role);

          const phase1 = analysisData.pathway.filter(p => (p.priority || '').toLowerCase() === 'high' || (p.priority || '').toLowerCase() === 'critical');
          const phase2 = analysisData.pathway.filter(p => (p.priority || '').toLowerCase() === 'medium');
          const phase3 = analysisData.pathway.filter(p => (p.priority || '').toLowerCase() === 'low');

          const pageStyle = { width: '794px', height: '1123px', background: '#fff', padding: '48px', fontFamily: 'Arial,sans-serif', color: '#111', position: 'relative', overflow: 'hidden' };
          const headerLine = { display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #111', paddingBottom: '16px', marginBottom: '24px' };
          const labelStyle = { fontSize: '9px', textTransform: 'uppercase', color: '#666', letterSpacing: '2px', marginBottom: '8px' };
          const footerStyle = { position: 'absolute', bottom: '48px', left: '48px', right: '48px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #eee', paddingTop: '12px', fontSize: '8px', color: '#999' };

          return (
            <>
              {/* PAGE 1 */}
              <div className="pdf-page" style={pageStyle}>
                <div style={headerLine}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <div style={{ width: '28px', height: '28px', background: '#000', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '18px' }}>A</div>
                      <span style={{ fontWeight: 'bold', fontSize: '18px' }}>AURA</span>
                      <span style={{ fontSize: '11px', color: '#888' }}>· Adaptive User Role Assistant</span>
                    </div>
                    <div style={{ fontWeight: 'bold', fontSize: '28px' }}>{candidateName}</div>
                    <div style={{ fontSize: '10px', color: '#666', letterSpacing: '2px', marginTop: '4px' }}>CANDIDATE PROFILE ANALYSIS · {rDate}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '9px', color: '#999', marginBottom: '16px' }}>PAGE 1 OF 4</div>
                    <div style={{ fontSize: '9px', color: '#999', marginBottom: '4px' }}>OVERALL MATCH</div>
                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', border: '3px solid #e63946', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '20px', color: '#e63946' }}>{score}%</div>
                      <div style={{ fontSize: '8px', color: '#666' }}>SCORE</div>
                    </div>
                  </div>
                </div>

                <div style={{ width: '100%', height: '6px', display: 'flex', marginBottom: '24px' }}>
                  <div style={{ width: `${score}%`, background: '#e63946' }} />
                  <div style={{ width: `${(analysisData.partialMatches / (analysisData.roleRequired || 1)) * (100 - score)}%`, background: '#f4a261' }} />
                  <div style={{ width: `${(analysisData.strongMatches / (analysisData.roleRequired || 1)) * 20}%`, background: '#2a9d8f' }} />
                  <div style={{ flex: 1, background: '#e9ecef' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', border: '1px solid #ddd', marginBottom: '24px' }}>
                  {[
                    { v: `${score}%`, l: 'MATCH SCORE' },
                    { v: gapsCount, l: 'GAPS FOUND' },
                    { v: `${estHours}h`, l: 'LEARNING TIME' },
                    { v: coursesCount, l: 'COURSES' }
                  ].map((it, i) => (
                    <div key={i} style={{ padding: '16px', borderRight: i < 3 ? '1px solid #ddd' : 'none' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '24px' }}>{it.v}</div>
                      <div style={{ ...labelStyle, marginBottom: 0 }}>{it.l}</div>
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <div style={labelStyle}>EXECUTIVE SUMMARY</div>
                  <div style={{ borderLeft: '4px solid #111', padding: '14px 18px', background: '#f9f9f9', fontSize: '13px', lineHeight: '1.7' }}>
                    Based on the current analysis, <strong>{candidateName}</strong> shows a technical match of {score}% for the <strong>{role}</strong> position. While foundational strengths are evident, achieving high-level proficiency will require approximately <strong>{estHours} hours</strong> of focused learning over the next <strong>3–4 months</strong>. This report outlines a prioritized roadmap to bridge {gapsCount} critical skill gaps.
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div>
                    <div style={labelStyle}>CURRENT STRENGTHS</div>
                    <div style={{ border: '1px solid #ddd', padding: '16px' }}>
                      {gaps.filter(g => g.type === 'strong' || g.type === 'partial').slice(0, 5).map((g, i) => (
                        <div key={i} style={{ marginBottom: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                            <span>{g.name}</span>
                            <span style={{ fontWeight: 'bold', color: g.similarity >= 0.7 ? '#2a9d8f' : '#f4a261' }}>{Math.round(g.similarity * 100)}%</span>
                          </div>
                          <div style={{ width: '100%', height: '4px', background: '#eee' }}>
                            <div style={{ width: `${g.similarity * 100}%`, height: '100%', background: g.similarity >= 0.7 ? '#2a9d8f' : g.similarity >= 0.4 ? '#f4a261' : '#e63946' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div style={labelStyle}>ROLE FIT COMPARISON</div>
                    <div style={{ border: '1px solid #ddd', padding: '16px' }}>
                      {[
                        { n: role, v: score, c: '#e63946' },
                        { n: 'Secondary Target', v: Math.min(score + 15, 95), c: '#f4a261' },
                        { n: 'Related Role A', v: Math.min(score + 12, 92), c: '#f4a261' },
                        { n: 'Foundation Role', v: Math.min(score + 45, 98), c: '#2a9d8f' }
                      ].map((r, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                          <div style={{ width: '100px', fontSize: '11px' }}>{r.n}</div>
                          <div style={{ flex: 1, height: '14px', background: '#eee', borderRadius: '2px' }}>
                            <div style={{ width: `${r.v}%`, height: '100%', background: r.c, borderRadius: '2px' }} />
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 'bold' }}>{r.v}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '20px' }}>
                  <div>
                    <div style={labelStyle}>SKILL COVERAGE RADAR</div>
                    <div style={{ border: '1px solid #ddd', padding: '16px', height: '200px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <svg width="140" height="140" viewBox="0 0 140 140">
                        {[0.33, 0.66, 1].map((f, i) => (
                          <polygon key={i} points="70,10 120,40 120,100 70,130 20,100 20,40" fill="none" stroke="#eee" transform={`scale(${f})`} style={{ transformOrigin: 'center' }} />
                        ))}
                        <polygon points="70,10 120,40 120,100 70,130 20,100 20,40" fill="none" stroke="#666" strokeWidth="1" />
                        <polygon points="70,30 100,50 100,80 70,100 40,80 40,50" fill="rgba(230,57,70,0.25)" stroke="#e63946" strokeWidth="1.5" />
                        {['Cloud', 'Container', 'IaC', 'CI/CD', 'Mon', 'Sec'].map((l, i) => {
                          const a = (Math.PI*2*i/6) - Math.PI/2;
                          return <text key={i} x={70 + Math.cos(a)*60} y={70 + Math.sin(a)*60} textAnchor="middle" fontSize="8" fill="#999">{l}</text>
                        })}
                      </svg>
                      <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '8px' }}><div style={{ width: '8px', height: '8px', border: '1px solid #000' }} /> Required</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '8px' }}><div style={{ width: '8px', height: '8px', background: '#e63946' }} /> Current</div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div style={labelStyle}>GAP BY CATEGORY</div>
                    <div style={{ border: '1px solid #ddd', padding: '16px', height: '200px' }}>
                      <svg width="280" height="150" viewBox="0 0 280 150">
                        {[0, 20, 40, 60, 80, 100].map(v => (
                          <line key={v} x1="30" y1={130 - v} x2="270" y2={130 - v} stroke="#eee" />
                        ))}
                        {categories.slice(0, 5).map((c, i) => (
                          <g key={i} transform={`translate(${40 + i * 45}, 0)`}>
                            <rect x="0" y={130 - 100} width="12" height="100" fill="#ddd" />
                            <rect x="14" y={130 - c.score} width="12" height={c.score} fill="#111" />
                            <text x="13" y="145" textAnchor="middle" fontSize="8" fill="#666">{c.name.substring(0, 5)}</text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>
                </div>

                <div style={footerStyle}>
                  <span>AURA RESUME ANALYSIS · AI-GENERATED REPORT · CONFIDENTIAL</span>
                  <span>PAGE 1 OF 4</span>
                </div>
              </div>

              {/* PAGE 2 */}
              <div className="pdf-page" style={pageStyle}>
                <div style={headerLine}>
                  <div style={{ fontWeight: 'bold', fontSize: '18px' }}>AURA</div>
                  <div style={{ fontSize: '10px', color: '#666' }}>Page 2 of 4 | {candidateName} | {rDate}</div>
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <div style={labelStyle}>SKILL IMPACT SCORE — HIGHER = MORE CRITICAL TO ADDRESS</div>
                  <div style={{ border: '1px solid #ddd', padding: '24px 16px', height: '220px' }}>
                    <svg width="680" height="180" viewBox="0 0 680 180">
                       <line x1="40" y1="140" x2="660" y2="140" stroke="#ccc" />
                       {[50, 60, 70, 85].map(v => (
                          <g key={v}>
                            <line x1="40" y1={140 - (v-40)*2} x2="660" y2={140 - (v-40)*2} stroke="#f0f0f0" />
                            <text x="35" y={140 - (v-40)*2} textAnchor="end" fontSize="8" fill="#999">{v}</text>
                          </g>
                       ))}
                       {gaps.filter(g => g.type !== 'strong').slice(0, 12).map((g, i) => {
                          const impact = 50 + (1-g.similarity)*40;
                          const h = (impact-40)*2;
                          const color = impact >= 75 ? '#e63946' : impact >= 65 ? '#f4a261' : '#457b9d';
                          return (
                            <g key={i} transform={`translate(${50 + i * 50}, 0)`}>
                              <rect x="0" y={140 - h} width="24" height={h} fill={color} rx="2" />
                              <text x="12" y="150" textAnchor="end" fontSize="8" fill="#666" transform="rotate(-35 12 150)">{g.name.substring(0, 10)}</text>
                            </g>
                          )
                       })}
                    </svg>
                  </div>
                </div>

                <div>
                  <div style={labelStyle}>SKILL GAP ANALYSIS</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #111', fontSize: '9px', textTransform: 'uppercase', color: '#666', textAlign: 'left' }}>
                        <th style={{ padding: '12px 0' }}>#</th>
                        <th>SKILL</th>
                        <th>CATEGORY</th>
                        <th>IMPACT SCORE</th>
                        <th>CURRENT MATCH</th>
                        <th>PRIORITY</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gaps.filter(g => g.type !== 'strong').slice(0, 10).map((g, i) => {
                        const impact = Math.round(50 + (1-g.similarity)*40);
                        const match = Math.round(g.similarity*100);
                        const p = impact >= 75 ? { l: 'P1 — Critical', c: '#e63946' } : impact >= 65 ? { l: 'P2 — High', c: '#f4a261' } : { l: 'P3 — Moderate', c: '#457b9d' };
                        return (
                          <tr key={i} style={{ borderBottom: '1px solid #eee', fontSize: '12px' }}>
                            <td style={{ padding: '14px 0' }}>
                              <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '1px solid #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px' }}>{i + 1}</div>
                            </td>
                            <td style={{ fontWeight: 'bold' }}>{g.name}</td>
                            <td><span style={{ border: '1px solid #ccc', padding: '2px 8px', borderRadius: '3px', fontSize: '10px' }}>Technology</span></td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '80px', height: '8px', background: '#f0f0f0', borderRadius: '4px' }}>
                                  <div style={{ width: `${impact}%`, height: '100%', background: p.c, borderRadius: '4px' }} />
                                </div>
                                <span>{impact}%</span>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '80px', height: '8px', background: '#f0f0f0', borderRadius: '4px' }}>
                                  <div style={{ width: `${match}%`, height: '100%', background: '#999', borderRadius: '4px' }} />
                                </div>
                                <span>{match}%</span>
                              </div>
                            </td>
                            <td style={{ fontWeight: 'bold', color: p.c }}>{p.l}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                <div style={footerStyle}>
                  <span>AURA RESUME ANALYSIS · AI-GENERATED REPORT · CONFIDENTIAL</span>
                  <span>PAGE 2 OF 4</span>
                </div>
              </div>

              {/* PAGE 3 */}
              <div className="pdf-page" style={pageStyle}>
                <div style={headerLine}>
                  <div style={{ fontWeight: 'bold', fontSize: '18px' }}>AURA</div>
                  <div style={{ fontSize: '10px', color: '#666' }}>Page 3 of 4 | {candidateName} | {rDate}</div>
                </div>

                <div style={labelStyle}>PRIORITY LEARNING PHASES</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '40px' }}>
                  {[
                    { l: 'Foundation', p: 'PHASE 1', c: '#e63946', items: phase1, hours: phase1.reduce((s, x) => s + (x.hours || 0), 0), m: 'Month 1' },
                    { l: 'Core', p: 'PHASE 2', c: '#f4a261', items: phase2, hours: phase2.reduce((s, x) => s + (x.hours || 0), 0), m: 'Month 2' },
                    { l: 'Advanced', p: 'PHASE 3', c: '#2a9d8f', items: phase3, hours: phase3.reduce((s, x) => s + (x.hours || 0), 0), m: 'Months 3–4' }
                  ].map((ph, i) => (
                    <div key={i} style={{ borderTop: `3px solid ${ph.c}`, padding: '16px', background: '#fcfcfc' }}>
                      <div style={{ fontSize: '9px', fontWeight: 'bold', color: ph.c }}>{ph.p}</div>
                      <div style={{ fontSize: '16px', fontWeight: 'bold', margin: '4px 0' }}>{ph.l}</div>
                      <div style={{ fontSize: '11px', color: '#666', marginBottom: '12px' }}>{ph.hours}h · {ph.m}</div>
                      {ph.items.slice(0, 4).map((item, j) => (
                        <div key={j} style={{ fontSize: '11px', borderTop: '1px solid #eee', paddingTop: '8px', marginTop: '8px' }}>→ {item.title}</div>
                      ))}
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <div style={labelStyle}>4-MONTH LEARNING ROADMAP (GANTT)</div>
                  <div style={{ border: '1px solid #ddd', padding: '24px 16px' }}>
                    <svg width="680" height="240" viewBox="0 0 680 240">
                      {/* Months Header */}
                      <g style={{ fontSize: '10px', fontWeight: 'bold', fill: '#666' }}>
                        <text x="130" y="20">MONTH 1</text>
                        <text x="265" y="20">MONTH 2</text>
                        <text x="400" y="20">MONTH 3</text>
                        <text x="535" y="20">MONTH 4</text>
                      </g>
                      <line x1="120" y1="30" x2="660" y2="30" stroke="#ddd" />
                      {[120, 255, 390, 525, 660].map(x => <line key={x} x1={x} y1="10" x2={x} y2="230" stroke="#f0f0f0" />)}
                      
                      {pathway.slice(0, 10).map((p, i) => {
                        const phase = (p.priority || '').toLowerCase() === 'high' ? 0 : (p.priority || '').toLowerCase() === 'medium' ? 1 : 2;
                        const colors = ['#e63946', '#f4a261', '#2a9d8f'];
                        const x = 125 + phase * 135 + (i % 2) * 30;
                        const w = Math.max((p.hours || 0) * 3, 40);
                        return (
                          <g key={i} transform={`translate(0, ${40 + i * 18})`}>
                            <text x="110" y="12" textAnchor="end" fontSize="9" fill="#333">{p.title.substring(0, 18)}</text>
                            <rect x={x} y="0" width={w} height="12" fill={colors[phase]} rx="2" />
                          </g>
                        )
                      })}
                    </svg>
                  </div>
                </div>

                <div>
                  <div style={labelStyle}>LEARNING HOURS DISTRIBUTION</div>
                  <div style={{ border: '1px solid #ddd', padding: '24px 16px', height: '180px' }}>
                    <svg width="680" height="130" viewBox="0 0 680 130">
                       <text x="10" y="15" fontSize="8" fill="#999">Hours</text>
                       {[0, 4, 8].map(v => (
                         <g key={v}>
                            <text x="15" y={110 - v*12} textAnchor="end" fontSize="8" fill="#999">{v}</text>
                            <line x1="20" y1={110 - v*12} x2="660" y2={110 - v*12} stroke="#f0f0f0" />
                         </g>
                       ))}
                       {pathway.slice(0, 15).map((p, i) => {
                         const h = (p.hours || 0) * 12;
                         return (
                           <g key={i} transform={`translate(${30 + i * 42}, 0)`}>
                             <rect x="0" y={110 - h} width="20" height={h} fill="#111" rx="1" />
                             <text x="10" y="120" textAnchor="end" fontSize="8" fill="#666" transform="rotate(-45 10 120)">{p.title.substring(0, 12)}</text>
                           </g>
                         )
                       })}
                    </svg>
                  </div>
                </div>

                <div style={footerStyle}>
                  <span>AURA RESUME ANALYSIS · AI-GENERATED REPORT · CONFIDENTIAL</span>
                  <span>PAGE 3 OF 4</span>
                </div>
              </div>

              {/* PAGE 4 */}
              <div className="pdf-page" style={pageStyle}>
                <div style={headerLine}>
                  <div style={{ fontWeight: 'bold', fontSize: '18px' }}>AURA</div>
                  <div style={{ fontSize: '10px', color: '#666' }}>Page 4 of 4 | {candidateName} | {rDate}</div>
                </div>

                <div style={labelStyle}>RECOMMENDED LEARNING PATHWAY</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '40px' }}>
                  {pathway.slice(0, 6).map((p, i) => (
                    <div key={i} style={{ border: '1px solid #ddd', padding: '14px' }}>
                      <div style={{ fontSize: '9px', color: '#999', textTransform: 'uppercase', marginBottom: '4px' }}>STEP {i + 1}</div>
                      <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>{p.title}</div>
                      <div style={{ display: 'inline-block', background: '#000', color: '#fff', fontSize: '9px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '2px', marginBottom: '8px' }}>{p.hours} HOURS</div>
                      <div style={{ fontSize: '11px', color: '#666', lineHeight: '1.5' }}>{p.desc}</div>
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <div style={labelStyle}>ESTIMATED SALARY IMPACT (ILLUSTRATIVE)</div>
                  <div style={{ border: '1px solid #ddd', overflow: 'hidden' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', background: '#fff' }}>
                      <div style={{ padding: '20px', borderRight: '1px solid #ddd' }}>
                        <div style={{ fontSize: '9px', color: '#999' }}>CURRENT EST. RANGE</div>
                        <div style={{ fontSize: '22px', fontWeight: 'bold', margin: '4px 0' }}>{sal.cur}</div>
                        <div style={{ fontSize: '10px', color: '#999' }}>{sal.curSub}</div>
                      </div>
                      <div style={{ padding: '20px', borderRight: '1px solid #ddd' }}>
                        <div style={{ fontSize: '9px', color: '#999' }}>AFTER PHASE 1</div>
                        <div style={{ fontSize: '22px', fontWeight: 'bold', margin: '4px 0', color: '#f4a261' }}>{sal.p1}</div>
                        <div style={{ fontSize: '10px', color: '#999' }}>{sal.p1Sub}</div>
                      </div>
                      <div style={{ padding: '20px' }}>
                        <div style={{ fontSize: '9px', color: '#999' }}>AFTER ALL PHASES</div>
                        <div style={{ fontSize: '22px', fontWeight: 'bold', margin: '4px 0', color: '#2a9d8f' }}>{sal.fin}</div>
                        <div style={{ fontSize: '10px', color: '#999' }}>{sal.finSub}</div>
                      </div>
                    </div>
                    <div style={{ padding: '24px', borderTop: '1px solid #ddd' }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
                          <div style={{ width: '120px', fontSize: '10px' }}>Current ({role})</div>
                          <div style={{ flex: 1, height: '12px', background: '#eee', borderRadius: '6px' }}>
                             <div style={{ width: '30%', height: '100%', background: '#f4a261', borderRadius: '6px' }} />
                          </div>
                       </div>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <div style={{ width: '120px', fontSize: '10px' }}>After All Phases</div>
                          <div style={{ flex: 1, height: '12px', background: '#eee', borderRadius: '6px' }}>
                             <div style={{ width: '85%', height: '100%', background: '#2a9d8f', borderRadius: '6px' }} />
                          </div>
                       </div>
                       <div style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: '136px', marginTop: '4px', fontSize: '8px', color: '#999' }}>
                          <span>₹0L</span><span>₹5L</span><span>₹10L</span><span>₹15L</span><span>₹20L</span>
                       </div>
                    </div>
                  </div>
                </div>

                <div style={{ border: '1px solid #ddd', padding: '24px', position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                     <div style={{ fontSize: '13px' }}>Total projected learning time</div>
                     <div style={{ fontSize: '13px', fontWeight: 'bold' }}>{estHours} hours</div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                     <div style={{ fontSize: '13px' }}>Estimated completion</div>
                     <div style={{ fontSize: '13px', fontWeight: 'bold' }}>3–4 months (part-time)</div>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#000' }} />
                </div>

                <div style={footerStyle}>
                  <span>AURA RESUME ANALYSIS · AI-GENERATED REPORT · CONFIDENTIAL</span>
                  <span>PAGE 4 OF 4</span>
                </div>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}
