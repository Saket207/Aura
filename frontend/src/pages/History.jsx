import { useState, useEffect, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useOutletContext, useNavigate, useLocation } from "react-router-dom";
import { auth } from "../firebase";
import axios from "axios";
import KnowledgeModal from "../components/KnowledgeModal";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:5000";

const SEVERITY_COLOR = (s) => s > 0.8 ? "#ef4444" : s > 0.5 ? "#f97316" : "#eab308";

export default function History() {
  const { user, setCurrentAnalysis, theme } = useOutletContext() || {};
  const [analyses, setAnalyses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [progress, setProgress] = useState({});
  const [expandedSteps, setExpandedSteps] = useState({});
  const [activeKO, setActiveKO] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Debounce mechanism for saving progress
  const debounceTimeoutRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    const fetchHistory = async () => {
       try {
         const token = await user.getIdToken();
         const { data } = await axios.get(`${BACKEND}/history`, {
           headers: { Authorization: `Bearer ${token}` },
         });
         setAnalyses(data.analyses || []);
         
         // If coming from Dashboard via redirect, select the newly generated one
         if (location.state?.latestResult) {
           const fresh = location.state.latestResult;
           setAnalyses(prev => {
             const exists = prev.find(p => p.analysis_id === fresh.analysis_id);
             if (exists) return prev;
             return [fresh, ...prev];
           });
           setSelected(fresh);
           setProgress(fresh.progress || {});
         } else if (data.analyses?.length > 0) {
            loadDetail(data.analyses[0].analysis_id);
         }
       } catch (err) {
         console.error(err);
       } finally {
         setLoadingList(false);
       }
    };

    fetchHistory();
  }, [user, location.state]);

  const loadDetail = async (analysisId) => {
    try {
      const token = await auth.currentUser.getIdToken();
      if (selected && selected.analysis_id === analysisId && selected.reasoning) {
        setProgress(selected.progress || {}); // Ensure progress is set even if not re-fetching
        return;
      }
      
      const { data } = await axios.get(`${BACKEND}/history/${analysisId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelected(data);
      setProgress(data.progress || {});
    } catch (err) {
      console.error(err);
    }
  };

  const toggleProgress = async (sIdx, rIdx) => {
    if (!selected) return;
    const key = `${sIdx}-${rIdx}`;
    const newProgress = { ...progress, [key]: !progress[key] };
    setProgress(newProgress);

    // Clear any existing debounce timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Set a new debounce timeout
    debounceTimeoutRef.current = setTimeout(async () => {
      try {
        const token = await auth.currentUser.getIdToken();
        const updatedAnalysis = { ...selected, progress: newProgress };
        await axios.post(`${BACKEND}/save`, updatedAnalysis, {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log("Progress saved to History");
        // Update local state mirrors
        setSelected(prev => ({ ...prev, progress: newProgress }));
        setAnalyses(prev => prev.map(a => 
          a.analysis_id === selected.analysis_id ? { ...a, progress: newProgress } : a
        ));
      } catch (err) {
        console.error("Failed to sync progress:", err);
      }
    }, 500);
  };

  const handleDelete = async (e, analysisId) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this session from your history?")) return;
    
    try {
      const token = await auth.currentUser.getIdToken();
      await axios.delete(`${BACKEND}/history/${analysisId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAnalyses(prev => prev.filter(a => a.analysis_id !== analysisId));
      if (selected?.analysis_id === analysisId) setSelected(null);
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete. Please try again.");
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const scoreColor = (score) => score > 60 ? "#22c55e" : score > 30 ? "#f97316" : "#ef4444";

  return (
    <div className="history-page">
      <style>{`
        .history-page {
          flex: 1;
          display: flex;
          background: var(--bg-primary);
          color: var(--text-primary);
          font-family: 'Sora', sans-serif;
          height: 100vh;
        }
        
        /* LEFT COLUMN: SESSIONS */
        .sessions-col {
          width: 340px;
          border-right: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          background: var(--bg-primary);
          flex-shrink: 0;
        }
        .sessions-header {
           padding: 24px 20px 16px;
           background: var(--bg-secondary);
           border-bottom: 1px solid var(--border-color);
        }
        .sessions-header h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .sessions-list {
           overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 8px; flex: 1;
        }

        .session-card {
           background: var(--bg-card);
           border: 1px solid var(--border-color);
           border-radius: 12px;
           padding: 16px 20px;
           cursor: pointer;
           display: flex;
           justify-content: space-between;
           align-items: center;
           transition: all 0.2s;
           position: relative;
           overflow: hidden;
        }
        .session-card:hover { background: var(--hover-bg); }
        .session-card.active {
           background: var(--accent-glow);
           border-color: var(--accent-color);
        }
        .session-card.active::before {
           content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent-color);
        }
        
        .sc-left p { margin: 0; }
        .sc-match { font-size: 15px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px !important; }
        .sc-meta { color: var(--text-secondary); font-size: 11px; margin-bottom: 2px !important; }

        .sc-right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }

        .sc-ring {
           width: 44px; height: 44px; border-radius: 50%;
           display: flex; align-items: center; justify-content: center;
           font-size: 12px; font-weight: 700; border: 2px solid currentColor;
        }

        .delete-btn {
           background: transparent; color: var(--text-muted); border: none; padding: 4px; 
           cursor: pointer; display: flex; align-items: center; justify-content: center;
           transition: all 0.2s; border-radius: 6px;
        }
        .delete-btn:hover { background: rgba(239,68,68,0.1); color: #ef4444; }

        /* ROADMAP / CHECKLIST STYLES */
        .roadmap-list { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
        .roadmap-item {
          background: var(--hover-bg); border: 1px solid var(--border-color);
          border-radius: 12px; padding: 16px; display: flex; align-items: flex-start; gap: 16px;
          transition: all 0.2s; cursor: pointer; position: relative;
        }
        .roadmap-item:hover { background: var(--accent-glow); border-color: var(--accent-color); }
        .roadmap-item.completed { border-left: 4px solid #22c55e; background: rgba(34,197,94,0.05); }

        .check-box {
           width: 20px; height: 20px; border-radius: 6px; border: 2px solid var(--border-color);
           flex-shrink: 0; display: flex; align-items: center; justify-content: center;
           margin-top: 2px; transition: all 0.2s;
        }
        .completed .check-box { background: #22c55e; border-color: #22c55e; }
        .check-box svg { color: white; display: none; }
        .completed .check-box svg { display: block; }

        .item-info { flex: 1; }
        .item-title { color: var(--text-primary); font-weight: 600; font-size: 15px; margin: 0 0 4px 0; }
        .item-meta { display: flex; gap: 12px; font-size: 11px; color: var(--text-secondary); }
        .item-meta span { display: flex; align-items: center; gap: 4px; }
        .btn-link { font-size: 11px; color: #06b6d4; text-decoration: none; padding: 4px 8px; border-radius: 4px; border: 1px solid rgba(6,182,212,0.3); transition: all 0.2s; }
        .btn-link:hover { background: rgba(6,182,212,0.1); border-color: #06b6d4; }

        /* RIGHT COLUMN: DETAILS */
        .details-col {
           flex: 1; padding: 40px 48px; overflow-y: auto; background: var(--bg-primary); display: flex; flex-direction: column; gap: 24px;
        }
        
        .card-exact {
           background: var(--bg-card); border-radius: 14px; border: 1px solid var(--border-color); padding: 24px 32px;
        }
        
        /* Top Hero Card */
        .hero-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
        .hero-title { font-size: 22px; font-weight: 700; margin: 0 0 4px; color: var(--text-primary); }
        .hero-sub { color: var(--text-secondary); font-size: 12px; margin: 0; }
        
        .hero-score { text-align: right; }
        .hero-score-val { font-size: 42px; font-weight: 800; line-height: 1; margin: 0 0 4px; }
        .hero-score-label { color: rgba(255,255,255,0.5); font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin: 0; }

        .hero-stats { display: flex; gap: 48px; }
        .hero-stat { display: flex; flex-direction: column; align-items: center; }
        .hero-stat-val { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
        .hero-stat-label { color: rgba(255,255,255,0.6); font-size: 12px; font-weight: 500; }

        /* Gaps Card */
        .card-title { font-size: 16px; font-weight: 700; color: #fff; margin: 0 0 20px; }
        .gaps-flex { display: flex; flex-wrap: wrap; gap: 12px; }
        .gap-chip {
           border: 1px solid #f97316; border-radius: 20px; padding: 6px 16px;
           display: flex; align-items: center; gap: 8px; background: rgba(249,115,22,0.05);
           position: relative; overflow: hidden;
        }
        .gap-chip::before {
           content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: #f97316; border-radius: 3px 0 0 3px;
        }
        .gap-chip-name { color: #fff; font-size: 13px; font-weight: 600; }
        .gap-chip-val { color: #f97316; font-size: 12px; font-weight: 700; }

        /* Pathway Card */
        .pathway-list { display: flex; flex-direction: column; gap: 12px; }
        .pathway-row {
           background: #0f172a; border: 1px solid rgba(255,255,255,0.04); border-radius: 12px;
           padding: 16px 20px; display: flex; align-items: center; gap: 20px; transition: all 0.2s; cursor: pointer;
        }
        .pathway-row:hover { background: rgba(6,182,212,0.05); border-color: rgba(6,182,212,0.2); transform: translateX(4px); }
        .pathway-num {
           width: 36px; height: 36px; border-radius: 10px; background: #06b6d4; color: #fff;
           display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0;
        }
        .pathway-content { flex: 1; }
        .pathway-title { color: #fff; font-size: 15px; font-weight: 700; margin: 0 0 4px; }
        .pathway-desc { color: rgba(255,255,255,0.5); font-size: 12px; margin: 0; line-height: 1.5; }
        
        .pathway-badges { display: flex; gap: 8px; flex-shrink: 0; }
        .badge-time { border: 1px solid rgba(6,182,212,0.3); color: #06b6d4; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
        .badge-free { background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); color: #22c55e; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; display: flex; align-items: center; gap: 4px; }

      `}</style>

      {/* LEFT CONTENT */}
      <div className="sessions-col">
         <div className="sessions-header">
           <h3>Past Sessions</h3>
         </div>
         <div className="sessions-list">
            {loadingList ? (
               <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, textAlign: "center", marginTop: 20 }}>Loading...</p>
            ) : analyses.length === 0 ? (
               <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, textAlign: "center", marginTop: 20 }}>No sessions found.</p>
            ) : (
               analyses.map((a) => {
                  const isActive = selected?.analysis_id === a.analysis_id;
                  const score = a.match_score || 0;
                  const c = scoreColor(score);
                   return (
                      <div 
                         key={a.analysis_id} 
                         className={`session-card ${isActive ? "active" : ""}`}
                         onClick={() => loadDetail(a.analysis_id)}
                      >
                         <div className="sc-left">
                            <p className="sc-match">Match: {score}%</p>
                            <p className="sc-meta">{formatDate(a.created_at)}</p>
                            <p className="sc-meta" style={{ color: "rgba(255,255,255,0.7)" }}>{a.gap_count} gaps found</p>
                         </div>
                         <div className="sc-right">
                            <div className="sc-ring" style={{ color: c }}>
                               {score}%
                            </div>
                            <button 
                               className="delete-btn" 
                               onClick={(e) => handleDelete(e, a.analysis_id)}
                               title="Delete session"
                            >
                               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>
                            </button>
                         </div>
                      </div>
                   );
               })
            )}
         </div>
      </div>

      {/* RIGHT CONTENT */}
      {selected ? (
         <div className="details-col">
            
            {/* HERO CARD */}
            <div className="card-exact">
               <div className="hero-header">
                  <div>
                     <h2 className="hero-title">Analysis Details</h2>
                     <p className="hero-sub">ID: {selected.analysis_id}</p>
                  </div>
                  <button 
                    onClick={() => {
                      setCurrentAnalysis(selected);
                      navigate("/dashboard");
                    }}
                    style={{
                      background: "#06b6d4",
                      color: "#000",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px 16px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      marginLeft: "auto",
                      marginRight: "16px"
                    }}
                  >
                    <span>View in Dashboard</span>
                    <span style={{ fontSize: "14px" }}>↗</span>
                  </button>
                  <div className="hero-score">
                     <p className="hero-score-val" style={{ color: scoreColor(selected.match_score || 0) }}>
                        {selected.match_score || 0}%
                     </p>
                     <p className="hero-score-label">MATCH SCORE</p>
                  </div>
               </div>

               <div className="hero-stats">
                  <div className="hero-stat">
                     <span className="hero-stat-val" style={{ color: "#ef4444" }}>{selected.gaps?.length || 0}</span>
                     <span className="hero-stat-label">Gaps Found</span>
                  </div>
                  <div className="hero-stat">
                     <span className="hero-stat-val" style={{ color: "#06b6d4" }}>{selected.total_hours || 0}h</span>
                     <span className="hero-stat-label">Total Hours</span>
                  </div>
                  <div className="hero-stat">
                     <span className="hero-stat-val" style={{ color: "#a855f7" }}>{selected.pathway?.length || 0}</span>
                     <span className="hero-stat-label">Courses</span>
                  </div>
               </div>
            </div>

            {/* SKILL GAPS */}
            <div className="card-exact">
               <h3 className="card-title">Skill Gaps</h3>
               <div className="gaps-flex">
                  {selected.gaps && selected.gaps.length > 0 ? (
                     selected.gaps.map((g) => {
                        // Fix NaN: Handle both formats {skill, gap_severity} and {name, similarity}
                        const name = g.name || g.skill;
                        const sev = g.gap_severity !== undefined ? g.gap_severity : (1 - (g.similarity || 0));
                        const coverage = Math.round((1 - sev) * 100);
                        return (
                           <div key={name} className="gap-chip">
                              <span className="gap-chip-name">{name}</span>
                              <span className="gap-chip-val">{coverage}%</span>
                           </div>
                        );
                     })
                  ) : (
                     <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, margin: 0 }}>No critical gaps identified.</p>
                   )}
               </div>
            </div>

            {/* LEARNING PATHWAY & PROGRESS */}
            <div className="card-exact" style={{ padding: '32px' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                  <h3 className="card-title" style={{ fontSize: 20, margin: 0 }}>Learning Roadmap & Progress</h3>
                  <button 
                    onClick={() => {
                      const allOn = (selected.pathway || []).reduce((acc, _, i) => ({ ...acc, [i]: true }), {});
                      setExpandedSteps(prev => Object.keys(prev).length === (selected.pathway||[]).length ? {} : allOn);
                    }}
                    style={{ background: 'transparent', border: 'none', color: '#06b6d4', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}
                  >
                    {Object.keys(expandedSteps).length === (selected.pathway||[]).length ? "Collapse All" : "Expand All"}
                  </button>
               </div>

               <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {selected.pathway && selected.pathway.length > 0 ? (
                     selected.pathway.map((p, sIdx) => {
                        const isExpanded = expandedSteps[sIdx];
                        const stepDone = (p.resources || []).length > 0 && 
                                         (p.resources || []).every((_, rIdx) => progress[`${sIdx}-${rIdx}`]);
                        
                        return (
                           <div key={sIdx} style={{ 
                              background: 'rgba(255,255,255,0.02)', 
                              border: `1px solid ${stepDone ? '#22c55e' : isExpanded ? 'rgba(6,182,212,0.3)' : 'rgba(255,255,255,0.05)'}`, 
                              borderRadius: 16, overflow: 'hidden', transition: 'all 0.3s' 
                           }}>
                              {/* Accordion Header */}
                              <div 
                                onClick={() => setExpandedSteps(prev => ({ ...prev, [sIdx]: !prev[sIdx] }))}
                                style={{ 
                                  padding: '20px 24px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16,
                                  background: isExpanded ? 'rgba(6,182,212,0.05)' : 'transparent',
                                  transition: 'background 0.2s'
                                }}
                              >
                                 <div style={{ 
                                    width: 32, height: 32, borderRadius: '50%', 
                                    background: stepDone ? '#22c55e' : 'rgba(6,182,212,0.1)', 
                                    color: stepDone ? '#000' : '#06b6d4', 
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', 
                                    fontSize: 14, fontWeight: 800, flexShrink: 0 
                                 }}>
                                    {stepDone ? '✓' : sIdx + 1}
                                 </div>
                                 <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                       <h4 style={{ fontSize: 16, color: '#fff', margin: 0 }}>{p.title}</h4>
                                       <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: 4 }}>
                                             ⏱ {p.duration_hours || p.hours || 0}h
                                          </span>
                                          <div style={{ 
                                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', 
                                            transition: 'transform 0.3s', color: 'rgba(255,255,255,0.3)' 
                                          }}>
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                                          </div>
                                       </div>
                                    </div>
                                 </div>
                              </div>

                              {/* Accordion Content */}
                              {isExpanded && (
                                <div style={{ padding: '0 24px 24px 72px', animation: 'fadeIn 0.3s ease' }}>
                                   <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', margin: '0 0 16px', lineHeight: 1.5 }}>{p.desc || p.why}</p>
                                   <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                      {(p.resources || []).map((r, rIdx) => {
                                         const isDone = !!progress[`${sIdx}-${rIdx}`];
                                         return (
                                            <label key={rIdx} style={{ 
                                               display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', 
                                               background: isDone ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.03)', 
                                               border: `1px solid ${isDone ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.05)'}`, 
                                               borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s' 
                                            }}>
                                               <input 
                                                 type="checkbox" 
                                                 checked={isDone} 
                                                 onChange={(e) => { e.stopPropagation(); toggleProgress(sIdx, rIdx); }} 
                                                 style={{ width: 18, height: 18, accentColor: '#22c55e', cursor: 'pointer' }}
                                               />
                                               <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                  <span style={{ 
                                                     fontSize: 14, fontWeight: 600, 
                                                     color: isDone ? 'rgba(255,255,255,0.4)' : '#fff', 
                                                     textDecoration: isDone ? 'line-through' : 'none' 
                                                  }}>
                                                     {r.name || r.title || 'Learning Resource'}
                                                  </span>
                                                  {r.url && (
                                                     <a 
                                                       href={r.url} target="_blank" rel="noreferrer" 
                                                       onClick={e => e.stopPropagation()} 
                                                       style={{ fontSize: 11, color: '#000', background: '#06b6d4', padding: '4px 10px', borderRadius: 6, textDecoration: 'none', fontWeight: 700 }}
                                                     >
                                                        Open ↗
                                                     </a>
                                                  )}
                                               </div>
                                            </label>
                                         );
                                      })}
                                   </div>
                                </div>
                              )}
                           </div>
                        );
                     })
                  ) : (
                     <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, margin: 0, textAlign: 'center' }}>No learning pathway found.</p>
                  )}
               </div>
            </div>

         </div>
      ) : (
         <div className="details-col" style={{ alignItems: "center", justifyContent: "center" }}>
            <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 14 }}>Select a session from the left to view details.</p>
         </div>
      )}

      {/* MODAL */}
      <KnowledgeModal
        isOpen={!!activeKO}
        onClose={() => setActiveKO(null)}
        data={activeKO}
      />
    </div>
  );
}
