import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Sidebar from "./components/Sidebar";
import Landing from "./pages/Landing";

function AppLayout() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentAnalysis, setCurrentAnalysis] = useState(null);
  const [theme, setTheme] = useState(localStorage.getItem("aura-theme") || "dark");

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("aura-theme", theme);
  }, [theme]);

  if (loading) {
    return <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }} />;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg-primary)", color: "var(--text-primary)" }}>
      <Sidebar user={user} theme={theme} setTheme={setTheme} />
      <div style={{ flex: 1, overflowX: "hidden", display: "flex", flexDirection: "column" }}>
        <Outlet context={{ user, currentAnalysis, setCurrentAnalysis, theme, setTheme }} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<History />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
