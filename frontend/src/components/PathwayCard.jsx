export default function PathwayCard({ pathway = [], totalHours = 0, onViewDetails }) {
  return (
    <div style={{ fontFamily: "'Sora', sans-serif" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h3 style={{ color: "#fff", margin: 0, fontSize: 18, fontWeight: 700 }}>
          Your Learning Pathway
        </h3>
        <div style={{
          background: "rgba(99,102,241,0.15)",
          border: "1px solid rgba(99,102,241,0.3)",
          borderRadius: 20, padding: "6px 16px",
          color: "#a5b4fc", fontSize: 13, fontWeight: 600,
        }}>
          ⏱ {totalHours}h total
        </div>
      </div>

      {/* Timeline */}
      <div style={{ position: "relative" }}>
        {/* Vertical line container with animated glowing trail */}
        <div style={{
          position: "absolute", left: 20, top: 0, bottom: 0,
          width: 2,
          background: "rgba(255,255,255,0.05)",
          borderRadius: 2,
          overflow: "hidden"
        }}>
           {/* The actual colored gradient line */}
           <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, #6366f1, #a855f7, transparent)" }} />
           
           {/* The glowing moving dot/trail */}
           <div style={{
              position: "absolute",
              top: 0, left: 0, right: 0, height: 60,
              background: "linear-gradient(to bottom, transparent, rgba(255,255,255,0.8), transparent)",
              boxShadow: "0 0 12px 2px rgba(255,255,255,0.8)",
              animation: "travelDown 3s linear infinite",
              zIndex: 10
           }} />
        </div>

        {pathway.map((step, i) => (
          <div key={step.course_id} style={{
            display: "flex", gap: 24, marginBottom: 20,
            animation: `fadeUp 0.4s ease ${i * 0.08}s both`,
          }}>
            {/* Step number bubble */}
            <div style={{
              width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 14, fontWeight: 800, color: "#fff",
              boxShadow: "0 4px 16px rgba(99,102,241,0.4)",
              position: "relative", zIndex: 1,
              transition: "transform 0.3s",
              cursor: "default"
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.15) rotate(5deg)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1) rotate(0)"}
            >
               {step.order}
            </div>

            {/* Card */}
            <div style={{
              flex: 1,
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 16, padding: "16px 20px",
              transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
              onMouseEnter={(e) => {
                 e.currentTarget.style.borderColor = "rgba(168,85,247,0.5)";
                 e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                 e.currentTarget.style.transform = "translateX(4px)";
                 e.currentTarget.style.boxShadow = "0 4px 24px rgba(168,85,247,0.1)";
              }}
              onMouseLeave={(e) => {
                 e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)";
                 e.currentTarget.style.background = "rgba(255,255,255,0.02)";
                 e.currentTarget.style.transform = "translateX(0)";
                 e.currentTarget.style.boxShadow = "none";
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <h4 style={{ color: "#fff", margin: 0, fontSize: 15, fontWeight: 600 }}>
                  {step.title}
                </h4>
                <div style={{ display: "flex", gap: 8, flexShrink: 0, marginLeft: 12 }}>
                  <span style={{
                    background: "rgba(99,102,241,0.15)",
                    border: "1px solid rgba(99,102,241,0.3)",
                    color: "#a5b4fc", fontSize: 11,
                    padding: "2px 10px", borderRadius: 20, fontWeight: 600,
                  }}>⏱ {step.duration_hours}h</span>
                  <button
                    onClick={() => onViewDetails(step.knowledge_object || { skill: step.title })}
                    style={{
                      background: "rgba(168,85,247,0.15)",
                      border: "1px solid rgba(168,85,247,0.3)",
                      color: "#d8b4fe", fontSize: 11,
                      padding: "2px 10px", borderRadius: 20, fontWeight: 600,
                      textDecoration: "none",
                      cursor: "pointer",
                      fontFamily: "'Sora', sans-serif",
                      transition: "all 0.2s"
                    }}
                    onMouseEnter={(e) => {
                       e.currentTarget.style.background = "rgba(168,85,247,0.25)";
                       e.currentTarget.style.transform = "translateY(-1px)";
                    }}
                    onMouseLeave={(e) => {
                       e.currentTarget.style.background = "rgba(168,85,247,0.15)";
                       e.currentTarget.style.transform = "translateY(0)";
                    }}
                   >
                    📑 Details
                  </button>
                </div>
              </div>
              <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 13, margin: 0, lineHeight: 1.6 }}>
                {step.why}
              </p>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes travelDown {
          0%   { transform: translateY(-100%); opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { transform: translateY(600px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
