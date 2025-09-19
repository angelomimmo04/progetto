// src/components/Login.jsx
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import styles from "../assets/Login.module.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [csrfToken, setCsrfToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Se l'utente è già loggato → home
  useEffect(() => {
    const saved = sessionStorage.getItem("user");
    if (saved) {
      try {
        const u = JSON.parse(saved);
        if (u?.username) {
          sessionStorage.setItem("playLogoAnimation", "true");
          navigate("/");
        }
      } catch {}
    }
  }, [navigate]);

  // --- CSRF helper ---
  async function ensureCsrf() {
    if (csrfToken) return csrfToken;
    const r = await fetch("/csrf-token", { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (d?.csrfToken) {
      setCsrfToken(d.csrfToken);
      return d.csrfToken;
    }
    throw new Error("CSRF token non disponibile");
  }

  // (opzionale) JWT per integrazioni esterne
  async function fetchAuthToken() {
    try {
      const res = await fetch("/api/auth-token", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        sessionStorage.setItem("token", data.token);
      }
    } catch (err) {
      console.error("Errore fetchAuthToken:", err);
    }
  }

  // --- Login user/pass ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const token = await ensureCsrf();

      const res = await fetch("/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": token, // <-- combacia col backend
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Errore ${res.status}`);
        return;
      }

      sessionStorage.setItem("user", JSON.stringify(data.user));
      await fetchAuthToken();
      onLogin?.(data.user);
      sessionStorage.setItem("playLogoAnimation", "true");
      navigate("/");
    } catch (err) {
      console.error(err);
      setError("Errore di rete o CSRF.");
    } finally {
      setLoading(false);
    }
  };

  // --- Google Sign-In (senza prompt automatico e senza doppie init) ---
  useEffect(() => {
    const initGsi = () => {
      if (!window.google || window.__gsi_inited) return;
      window.__gsi_inited = true;

      window.google.accounts.id.initialize({
        // ⚠️ assicurati che questo client_id abbia tra gli "Authorized JavaScript origins"
        // http://localhost:5173 (e i domini di produzione)
        client_id:
          "42592859457-ausft7g5gohk7mf96st2047ul9rk8o0v.apps.googleusercontent.com",
        callback: async ({ credential }) => {
          try {
            const res = await fetch("/auth/google", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id_token: credential }),
            });
            if (!res.ok) throw new Error("Errore login Google");
            const data = await res.json();
            sessionStorage.setItem("user", JSON.stringify(data.user));
            await fetchAuthToken();
            onLogin?.(data.user);
            sessionStorage.setItem("playLogoAnimation", "true");
            navigate("/");
          } catch (err) {
            console.error(err);
            alert("Errore durante login con Google");
          }
        },
      });

      const btn = document.getElementById("googleSignInButton");
      if (btn) {
        window.google.accounts.id.renderButton(btn, {
          theme: "outline",
          size: "large",
          type: "standard",
        });
      }
      // NIENTE prompt automatico per evitare "Only one navigator.credentials.get..."
    };

    if (window.google) {
      initGsi();
      return;
    }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = initGsi;
    document.body.appendChild(s);
    // non rimuovo lo script al cleanup per evitare re-fetch multipli
  }, [navigate, onLogin]);

  return (
    <div className={styles.loginPage}>
      <header>
        <img src="/logobepoli.png" alt="Logo" className={styles.logo} />
      </header>

      <form onSubmit={handleSubmit} className={styles.formBox}>
        <h2 className={styles.scritta}>BePoli</h2>

        <input
          type="text"
          placeholder="Username"
          value={username}
          required
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          required
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />

        <button type="submit" disabled={loading}>
          {loading ? "Attendere..." : "Login"}
        </button>

        {error && <p style={{ color: "red", marginTop: 8 }}>{error}</p>}

        <div className={styles.loginLink}>
          <span>Non hai un account?</span>
          <Link to="/register">Iscriviti</Link>
        </div>
      </form>

      <span>oppure</span>
      <div id="googleSignInButton" className={styles.googleButton} />
    </div>
  );
}


