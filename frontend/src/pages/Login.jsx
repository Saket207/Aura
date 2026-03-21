import { useNavigate } from "react-router-dom";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../firebase";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";

export default function Login() {
  const navigate = useNavigate();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) navigate("/dashboard");
    });
    return unsub;
  }, [navigate]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, provider);
      navigate("/dashboard");
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  return (
    <div className="login-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;600;800&display=swap');

        .login-container {
          min-height: 100vh;
          background: #020617;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Sora', sans-serif;
          position: relative;
          overflow: hidden;
        }

        /* Abstract Glow */
        .glow-1 {
          position: absolute; width: 60vw; height: 60vw;
          background: radial-gradient(circle, rgba(56,189,248,0.15) 0%, transparent 60%);
          pointer-events: none; top: -30vw; left: -20vw;
        }
        .glow-2 {
          position: absolute; width: 50vw; height: 50vw;
          background: radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 60%);
          pointer-events: none; bottom: -20vw; right: -20vw;
        }

        /* Floating Chips */
        .chip {
          position: absolute;
          padding: 8px 16px;
          border-radius: 20px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          backdrop-filter: blur(8px);
          font-size: 14px;
          font-weight: 600;
          color: rgba(255,255,255,0.8);
          animation: float 10s infinite ease-in-out;
          box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        }
        .chip-1 { top: 20%; left: 15%; animation-delay: 0s; border-color: rgba(56,189,248,0.3); color: #38bdf8; }
        .chip-2 { top: 30%; right: 15%; animation-delay: -2s; border-color: rgba(167,139,250,0.3); color: #a78bfa; }
        .chip-3 { bottom: 25%; left: 20%; animation-delay: -4s; border-color: rgba(34,197,94,0.3); color: #4ade80; }
        .chip-4 { bottom: 35%; right: 20%; animation-delay: -6s; border-color: rgba(244,63,94,0.3); color: #fb7185; }
        .chip-5 { top: 15%; right: 40%; animation-delay: -8s; border-color: rgba(234,179,8,0.3); color: #facc15; }

        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(-2deg); }
          50% { transform: translateY(-30px) rotate(2deg); }
        }

        /* Main Card */
        .login-card {
          position: relative;
          z-index: 10;
          text-align: center;
          padding: 60px 40px;
          border-radius: 24px;
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.05);
          backdrop-filter: blur(20px);
          box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
          max-width: 600px;
        }

        .login-title {
          font-size: 56px;
          font-weight: 800;
          margin: 0 0 16px;
          letter-spacing: -2px;
          background: linear-gradient(135deg, #fff 0%, #cbd5e1 100%);
          -webkit-background-clip: text;
          color: transparent;
        }
        .login-title span {
          background: linear-gradient(135deg, #38bdf8 0%, #818cf8 100%);
          -webkit-background-clip: text;
        }

        .login-subtitle {
          font-size: 16px;
          line-height: 1.6;
          color: rgba(255,255,255,0.6);
          margin: 0 0 48px;
        }

        .btn-google {
          background: #fff;
          color: #0f172a;
          border: none;
          padding: 16px 32px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'Sora', sans-serif;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          width: 100%;
          box-shadow: 0 10px 25px rgba(255,255,255,0.1);
        }
        .btn-google:hover {
          transform: translateY(-2px);
          box-shadow: 0 15px 35px rgba(255,255,255,0.2);
        }
      `}</style>
      
      <div className="glow-1" />
      <div className="glow-2" />

      {/* Animated Skill Nodes */}
      <div className="chip chip-1">React.js</div>
      <div className="chip chip-2">PyTorch Models</div>
      <div className="chip chip-3">Kubernetes</div>
      <div className="chip chip-4">CI/CD Pipelines</div>
      <div className="chip chip-5">Kafka Streams</div>

      <div className="login-card">
        <h1 className="login-title">AURA <span>AI</span></h1>
        <p className="login-subtitle">
          The ultimate adaptive onboarding engine. Upload your resume and a target 
          Job Description to instantly generate a hyper-personalized NLP gap analysis 
          and curated learning pathway.
        </p>

        <button className="btn-google" onClick={handleLogin}>
          <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l2.85-2.22.83-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            <path d="M1 1h22v22H1z" fill="none"/>
          </svg>
          Continue with Google
        </button>
      </div>
    </div>
  );
}
