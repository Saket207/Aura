import { RadialBarChart, RadialBar, PolarAngleAxis, Radar, RadarChart, PolarGrid, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

const SEVERITY_COLOR = (s) => s > 0.8 ? "#ef4444" : s > 0.5 ? "#f97316" : "#eab308";
const SEVERITY_LABEL = (s) => s > 0.8 ? "Critical" : s > 0.5 ? "Moderate" : "Minor";

export default function GapDisplay({ result, onViewDetails }) {
  const { user_skills = [], jd_skills = [], gaps = [], match_score = 0 } = result;
  const strong = jd_skills.filter(s => !gaps.find(g => g.skill === s));

  // Build Radar Data
  // Cap it at top 8 skills so the chart doesn't become a tangled mess
  const radarData = jd_skills.slice(0, 8).map(skill => {
    const gap = gaps.find(g => g.skill === skill);
    const userScore = gap ? Math.max(0, 100 - gap.gap_severity * 100) : 100;
    return {
      subject: skill.length > 15 ? skill.substring(0, 12) + "..." : skill,
      Actual: userScore,
      Required: 100,
      fullSkillName: skill
    };
  });

  return (
    <div style={{ fontFamily: "'Sora', sans-serif" }}>
      {/* Match Score Hero */}
      <div style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 20, padding: "32px",
        display: "flex", alignItems: "center", gap: 40,
        marginBottom: 24,
        position: "relative",
        overflow: "hidden"
      }}>
        {/* Subtle glow orb behind the score */}
        <div style={{
          position: "absolute", left: '5%', top: '10%', width: 150, height: 150,
          background: match_score > 60 ? "rgba(34,197,94,0.15)" : match_score > 30 ? "rgba(249,115,22,0.15)" : "rgba(239,68,68,0.15)",
          filter: "blur(40px)", borderRadius: "50%", pointerEvents: "none"
        }} />
        
        <div style={{ width: 140, height: 140, flexShrink: 0, position: "relative" }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart cx="50%" cy="50%" innerRadius="65%" outerRadius="100%"
              data={[{ value: match_score, fill: match_score > 60 ? "#22c55e" : match_score > 30 ? "#f97316" : "#ef4444" }]}
              startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar dataKey="value" cornerRadius={8} background={{ fill: "rgba(255,255,255,0.05)" }} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div style={{ textAlign: "center", marginTop: -80, position: "relative" }}>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#fff" }}>{match_score}%</span>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, margin: 0 }}>Match Score</p>
          </div>
        </div>

        <div style={{ flex: 1, zIndex: 1 }}>
          <h3 style={{ color: "#fff", margin: "0 0 8px", fontSize: 20, fontWeight: 700 }}>
            Role Readiness Overview
          </h3>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, margin: "0 0 20px", lineHeight: 1.6 }}>
            You match <strong style={{ color: "#a5b4fc" }}>{strong.length}</strong> of{" "}
            <strong style={{ color: "#a5b4fc" }}>{jd_skills.length}</strong> required skills.{" "}
            <strong style={{ color: "#f87171" }}>{gaps.length}</strong> gap(s) identified.
          </p>
          <div style={{ display: "flex", gap: 16 }}>
            {[
              { label: "Skills You Have", value: user_skills.length, color: "#22c55e" },
              { label: "Role Requires", value: jd_skills.length, color: "#6366f1" },
              { label: "Gaps Found", value: gaps.length, color: "#ef4444" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{
                background: "rgba(255,255,255,0.04)",
                border: `1px solid ${color}33`,
                borderRadius: 12, padding: "12px 20px", textAlign: "center",
                transition: "transform 0.2s",
                cursor: "default"
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-2px)"}
              onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}>
                <div style={{ fontSize: 24, fontWeight: 800, color }}>{value}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Spider Chart & Gaps 2-Col Layout */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 24, alignItems: "stretch" }}>
        
        {/* Radar Chart Panel */}
        <div style={{
          background: "rgba(99,102,241,0.03)",
          border: "1px solid rgba(99,102,241,0.15)",
          borderRadius: 16, padding: 20,
          display: "flex", flexDirection: "column",
          position: "relative"
        }}>
          <h4 style={{ color: "#a5b4fc", margin: "0 0 16px", fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            🕸️ Competency Radar
          </h4>
          <div style={{ flex: 1, minHeight: 250, width: "100%", position: "relative", left: -10 }}>
            {radarData.length > 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: 600 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Required" dataKey="Required" stroke="rgba(99,102,241,0.5)" fill="none" />
                  <Radar name="Actual" dataKey="Actual" stroke="#22c55e" fill="#22c55e" fillOpacity={0.4} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e1e2f", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff", fontFamily: "'Sora', sans-serif" }}
                    itemStyle={{ color: "#a5b4fc", fontSize: 12 }}
                    labelStyle={{ color: "#fff", fontWeight: "bold", marginBottom: 4 }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
               <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.3)", fontSize: 12 }}>
                 Not enough overlapping skills to generate radar.
               </div>
            )}
          </div>
        </div>

        {/* Actionable Gaps List */}
        <div style={{
          background: "rgba(239,68,68,0.02)",
          border: "1px solid rgba(239,68,68,0.15)",
          borderRadius: 16, padding: 20,
          display: "flex", flexDirection: "column"
        }}>
          <h4 style={{
            color: "#f87171", margin: "0 0 16px", fontSize: 13,
            fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
            display: "flex", justifyContent: "space-between"
          }}>
            <span>⚡ Actionable Gaps</span>
            <span style={{ color: "rgba(255,255,255,0.4)" }}>Click for resources</span>
          </h4>
          
          <div style={{ flex: 1, overflowY: "auto", paddingRight: 4, maxHeight: 250 }} className="scrollbar-hide">
            {gaps.length === 0 ? (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, margin: 0, textAlign: "center" }}>
                  Perfect fit! Your skills completely align with the requirements.
                </p>
              </div>
            ) : gaps.map((g, i) => (
              <div 
                key={g.skill} 
                onClick={() => onViewDetails && onViewDetails(g.knowledge_object || { skill: g.skill, description: "Detailed information coming soon.", resources: { articles: [], videos: [], courses: [] } })}
                style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  marginBottom: 10, padding: "10px 14px",
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: 12,
                  borderLeft: `4px solid ${SEVERITY_COLOR(g.gap_severity)}`,
                  cursor: "pointer",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  animation: `fadeUp 0.4s ease ${i * 0.05}s both`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.08)";
                  e.currentTarget.style.transform = "translateX(4px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.03)";
                  e.currentTarget.style.transform = "translateX(0)";
                }}
              >
                <div>
                  <span style={{ color: "#fff", fontSize: 14, fontWeight: 600, display: "block", marginBottom: 2 }}>{g.skill}</span>
                  <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>{g.reason}</span>
                </div>
                
                <span style={{
                  fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 20,
                  background: `${SEVERITY_COLOR(g.gap_severity)}22`,
                  color: SEVERITY_COLOR(g.gap_severity),
                  border: `1px solid ${SEVERITY_COLOR(g.gap_severity)}44`,
                  boxShadow: `0 0 10px ${SEVERITY_COLOR(g.gap_severity)}22`
                }}>
                  {SEVERITY_LABEL(g.gap_severity)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <style>{`
        /* Hide scrollbar for clean gap list */
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
