// src/App.jsx
import { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";   
import SearchPage from "./pages/SearchPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ModificaProfilo from "./pages/ModificaProfilo.jsx"; 

  


import "./assets/style9.css";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const playAnimation = sessionStorage.getItem("playLogoAnimation");
    if (playAnimation === "true") {
      const logo = document.getElementById("logo");
      if (logo) logo.classList.add("logo-entrance");
      sessionStorage.removeItem("playLogoAnimation");
    }
  }, []);

  // prendo CSRF appena parte l’app (serve per POST protette)
  useEffect(() => {
    fetch("/csrf-token", { credentials: "include" })
      .then(r => r.json())
      .then(d => d?.csrfToken && sessionStorage.setItem("csrfToken", d.csrfToken))
      .catch(err => console.error("Errore CSRF:", err));
  }, []);

  const handleLogin = (loggedUser) => {
    setUser(loggedUser);
    sessionStorage.setItem("user", JSON.stringify(loggedUser));
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} /> {/* 👈 NUOVA ROUTE */}
        <Route path="/modificaprofilo" element={user ? <ModificaProfilo /> : <Navigate to="/login" />} />
        <Route path="/" element={user ? <Home user={user} /> : <Navigate to="/login" />} />
        <Route path="/search" element={user ? <SearchPage /> : <Navigate to="/login" />} />
        <Route path="/profile" element={user ? <ProfilePage /> : <Navigate to="/login" />} />
        <Route path="/profile/:id" element={user ? <ProfilePage /> : <Navigate to="/login" />} />

        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
    </Router>
  );
}

