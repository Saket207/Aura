import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate, useLocation } from "react-router-dom";

export default function Navbar({ user, onBurgerClick }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <>
      <style>{`
        .aura-nav {
          position: sticky;
          top: 0;
          z-index: 100;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 32px;
          background: rgba(10,22,40,0.85);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(255,255,255,0.06);
          font-family: 'Sora', sans-serif;
        }

        .aura-nav-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
        }
        .aura-nav-logo-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: linear-gradient(135deg, #3b82f6, #6366f1);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 800;
          color: #fff;
        }
        .aura-nav-logo-text {
          color: #fff;
          font-weight: 700;
          font-size: 17px;
          letter-spacing: 1px;
        }

        .aura-nav-links {
          display: flex;
          gap: 4px;
        }
        .aura-nav-link {
          padding: 7px 18px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          font-family: 'Sora', sans-serif;
          transition: all 0.2s;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(255,255,255,0.45);
        }
        .aura-nav-link:hover {
          color: rgba(255,255,255,0.8);
          background: rgba(255,255,255,0.04);
        }
        .aura-nav-link.active {
          background: rgba(59,130,246,0.12);
          border-color: rgba(59,130,246,0.25);
          color: #93c5fd;
        }

        .aura-nav-user {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .aura-nav-avatar {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 2px solid rgba(59,130,246,0.4);
        }
        .aura-nav-name {
          color: rgba(255,255,255,0.45);
          font-size: 13px;
        }
        .aura-nav-logout {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.35);
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 12px;
          cursor: pointer;
          font-family: 'Sora', sans-serif;
          transition: all 0.2s;
        }
        .aura-nav-logout:hover {
          background: rgba(239,68,68,0.1);
          border-color: rgba(239,68,68,0.3);
          color: #fca5a5;
        }

        .aura-burger {
          display: none;
          background: none;
          border: none;
          cursor: pointer;
          padding: 8px;
          color: rgba(255,255,255,0.6);
        }
        @media (max-width: 900px) {
          .aura-burger { display: flex; align-items: center; }
          .aura-nav-links { display: none; }
          .aura-nav-name { display: none; }
        }
      `}</style>

      <nav className="aura-nav">
        {/* Left */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button className="aura-burger" onClick={onBurgerClick} aria-label="Menu">
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="19" y2="6" />
              <line x1="3" y1="11" x2="19" y2="11" />
              <line x1="3" y1="16" x2="19" y2="16" />
            </svg>
          </button>
          <div className="aura-nav-logo" onClick={() => navigate("/dashboard")}>
            <div className="aura-nav-logo-icon">▲</div>
            <span className="aura-nav-logo-text">AURA</span>
          </div>
        </div>

        {/* Center */}
        <div className="aura-nav-links">
          {[
            { label: "Analyze", path: "/dashboard" },
            { label: "History", path: "/history" },
          ].map(({ label, path }) => (
            <button
              key={path}
              className={`aura-nav-link ${location.pathname === path ? "active" : ""}`}
              onClick={() => navigate(path)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right */}
        <div className="aura-nav-user">
          {user?.photoURL && (
            <img src={user.photoURL} alt="" className="aura-nav-avatar" />
          )}
          <span className="aura-nav-name">
            {user?.displayName?.split(" ")[0]}
          </span>
          <button className="aura-nav-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>
    </>
  );
}
