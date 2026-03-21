import { useNavigate, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function Sidebar({ user, theme, setTheme }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: "⊞" },
    { label: "History", path: "/history", icon: "⏱" },
  ];

  return (
    <div className="aura-sidebar">
      {/* Logo */}
      <div className="sidebar-logo" onClick={() => navigate("/dashboard")}>
        <div className="sidebar-logo-icon">
           <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 12L12 22L22 12L12 2Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
              <circle cx="12" cy="12" r="3" fill="currentColor"/>
           </svg>
        </div>
        <div className="sidebar-logo-text">
          <span className="title">AURA</span>
          <span className="subtitle">AI ENGINE</span>
        </div>
      </div>

      {/* Navigation */}
      <div className="sidebar-section">
        <h4 className="sidebar-heading">NAVIGATION</h4>
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button 
                key={item.path} 
                className={`sidebar-link ${isActive ? "active" : ""}`}
                onClick={() => navigate(item.path)}
              >
                <span className="link-icon">{item.icon}</span>
                <span className="link-text">{item.label}</span>
                {isActive && <div className="link-active-dot" />}
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ flex: 1 }} />

      {/* Bottom Section */}
      <div className="sidebar-bottom">
        {/* Toggle Mode */}
        <div className="sidebar-dark-mode" onClick={toggleTheme} style={{ cursor: "pointer" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 13 }}>{theme === "dark" ? "🌙" : "☀️"}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>
              {theme === "dark" ? "Dark Mode" : "Light Mode"}
            </span>
          </div>
          <div className={`toggle-switch ${theme === "dark" ? "active" : ""}`}>
             <div className="toggle-knob" />
          </div>
        </div>

        {/* User Profile */}
        <div className="sidebar-user">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="sidebar-avatar" />
          ) : (
            <div className="sidebar-avatar-placeholder">
              {user?.displayName ? user.displayName.charAt(0) : "U"}
            </div>
          )}
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{user?.displayName?.split(" ")[0] || "User"}</span>
            <button className="sidebar-user-logout" onClick={handleLogout}>
              <span>[→</span> Signout
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .aura-sidebar {
          width: 260px;
          height: 100vh;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          padding: 24px 20px;
          font-family: 'Sora', sans-serif;
          position: sticky;
          top: 0;
          flex-shrink: 0;
          box-sizing: border-box;
          transition: background 0.3s ease, border 0.3s ease;
        }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          margin-bottom: 48px;
          padding-left: 8px;
        }
        .sidebar-logo-icon {
          color: var(--accent-color);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sidebar-logo-text {
          display: flex;
          flex-direction: column;
        }
        .sidebar-logo-text .title {
          color: var(--text-primary);
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 0.5px;
          line-height: 1.1;
        }
        .sidebar-logo-text .subtitle {
          color: var(--text-muted);
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.5px;
          margin-top: 1px;
        }

        .sidebar-heading {
          color: var(--text-muted);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          margin: 0 0 16px 12px;
        }

        .sidebar-nav {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .sidebar-link {
          background: transparent;
          border: none;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          position: relative;
          color: var(--text-secondary);
        }
        .sidebar-link:hover {
          background: var(--hover-bg);
          color: var(--text-primary);
        }
        .sidebar-link.active {
          background: var(--accent-glow);
          color: var(--accent-color);
          border-radius: 4px 16px 16px 4px;
        }
        .link-icon { font-size: 16px; }
        .link-text { font-size: 14px; font-weight: 600; }
        .link-active-dot {
          position: absolute; right: 12px; width: 5px; height: 5px;
          border-radius: 50%; background: var(--accent-color); box-shadow: 0 0 8px var(--accent-color);
        }

        .sidebar-bottom { display: flex; flex-direction: column; gap: 16px; }

        .sidebar-dark-mode {
          background: var(--bg-card); border-radius: 12px; padding: 12px 16px;
          display: flex; align-items: center; justify-content: space-between;
          border: 1px solid var(--border-color);
          transition: all 0.3s ease;
        }
        .sidebar-dark-mode:hover {
           background: var(--hover-bg);
           border-color: var(--accent-color);
        }
        .toggle-switch {
          width: 38px; height: 20px; border-radius: 20px; background: var(--border-color);
          position: relative; transition: all 0.3s ease;
        }
        .toggle-switch.active { background: var(--accent-color); }
        .toggle-knob {
          width: 14px; height: 14px; background: #fff; border-radius: 50%;
          position: absolute; top: 3px; left: 3px; 
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .toggle-switch.active .toggle-knob { transform: translateX(18px); }

        .sidebar-user {
          background: var(--bg-card); border-radius: 12px; padding: 12px 16px;
          display: flex; align-items: center; gap: 12px; border: 1px solid var(--border-color);
          transition: all 0.3s ease;
        }
        .sidebar-avatar { width: 32px; height: 32px; border-radius: 8px; object-fit: cover; }
        .sidebar-avatar-placeholder {
          width: 32px; height: 32px; border-radius: 8px; background: var(--accent-glow);
          color: var(--accent-color); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px;
        }
        .sidebar-user-info { display: flex; flex-direction: column; gap: 2px; }
        .sidebar-user-name { color: var(--text-primary); font-size: 13px; font-weight: 600; text-transform: capitalize; }
        .sidebar-user-logout { border: none; background: none; color: var(--text-muted); font-size: 11px; padding: 0; cursor: pointer; text-align: left; transition: color 0.1s; }
        .sidebar-user-logout:hover { color: #ef4444; }
      `}</style>
    </div>
  );
}
